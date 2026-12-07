import os
import re
from dotenv import load_dotenv
from openai import OpenAI, AuthenticationError, RateLimitError, BadRequestError, NotFoundError, APIConnectionError
import google.generativeai as genai
from google.api_core import exceptions as google_exceptions


class ProviderAPIError(Exception):
    """Structured error raised for provider authentication, quota, or request failures."""

    def __init__(self, message, status_code=400, code="api_error"):
        super().__init__(message)
        self.status_code = status_code
        self.code = code


def sanitize_key(raw_key):
    """Trim whitespace and accidental wrapping quotes from an API key."""
    if not raw_key or not isinstance(raw_key, str):
        return None
    cleaned = raw_key.strip().strip('"').strip("'")
    return cleaned if cleaned else None


def _get_env_key(provider):
    load_dotenv(override=True)
    env_var = "OPENAI_API_KEY" if provider == "openai" else "GEMINI_API_KEY"
    return sanitize_key(os.getenv(env_var))


def get_env_key_status():
    """Return whether server-side .env keys exist for each provider without exposing values."""
    return {
        "openai": bool(_get_env_key("openai")),
        "gemini": bool(_get_env_key("gemini")),
    }


def resolve_api_key(provider, api_key=None):
    """Resolve and validate the API key for the requested provider."""
    provider = (provider or "openai").lower().strip()
    if provider not in {"openai", "gemini"}:
        raise ProviderAPIError(f"Unknown provider: {provider}", status_code=400, code="unknown_provider")

    client_key = sanitize_key(api_key)
    env_key = _get_env_key(provider)
    using_env = client_key is None
    key = client_key or env_key

    if not key:
        label = "OpenAI" if provider == "openai" else "Google Gemini"
        raise ProviderAPIError(
            f"{label} API key is missing. Enter your key in AI Settings or configure it in .env.",
            status_code=400,
            code="missing_key",
        )

    # Catch common cross-provider key mixups before making an external call
    if provider == "openai" and key.startswith("AIza"):
        raise ProviderAPIError(
            "This looks like a Google Gemini key (starts with 'AIza'), but OpenAI is selected. Switch provider to Google Gemini or enter an OpenAI key.",
            status_code=400,
            code="provider_mismatch",
        )
    if provider == "gemini" and key.startswith("sk-"):
        raise ProviderAPIError(
            "This looks like an OpenAI key (starts with 'sk-'), but Google Gemini is selected. Switch provider to OpenAI or enter a Gemini key.",
            status_code=400,
            code="provider_mismatch",
        )

    return key, using_env


def _sanitize_history(history, max_turns=20):
    """Filter and normalize conversation history messages."""
    if not isinstance(history, list):
        return []
    cleaned = []
    for item in history[-max_turns:]:
        if not isinstance(item, dict):
            continue
        role = item.get("role")
        content = item.get("content")
        if item.get("isError"):
            continue
        if role in {"user", "assistant"} and isinstance(content, str) and content.strip():
            cleaned.append({"role": role, "content": content.strip()})
    return cleaned


def verify_api_key(provider="openai", api_key=None):
    """Verify an API key (or .env fallback) against the provider and return supported models."""
    provider = (provider or "openai").lower().strip()
    key, using_env = resolve_api_key(provider, api_key)

    if provider == "openai":
        try:
            client = OpenAI(api_key=key)
            models_resp = client.models.list()
            chat_models = sorted(
                {
                    m.id
                    for m in getattr(models_resp, "data", [])
                    if any(m.id.startswith(prefix) for prefix in ("gpt-", "o1", "o3", "o4"))
                }
            )
            return {
                "valid": True,
                "provider": "openai",
                "using_env": using_env,
                "message": f"OpenAI API key verified ({'server .env' if using_env else 'local key'}).",
                "models": chat_models[:25],
            }
        except AuthenticationError as err:
            raise ProviderAPIError(
                f"Invalid OpenAI API key: {err}",
                status_code=401,
                code="invalid_key",
            )
        except RateLimitError as err:
            raise ProviderAPIError(
                f"OpenAI key recognized, but quota or rate limit exceeded: {err}",
                status_code=429,
                code="quota_exceeded",
            )
        except APIConnectionError as err:
            raise ProviderAPIError(
                f"Could not connect to OpenAI API: {err}",
                status_code=502,
                code="network_error",
            )
        except Exception as err:
            raise ProviderAPIError(f"OpenAI verification failed: {err}", status_code=400, code="api_error")

    # Google Gemini verification
    try:
        genai.configure(api_key=key)
        available = _list_gemini_text_models()
        return {
            "valid": True,
            "provider": "gemini",
            "using_env": using_env,
            "message": f"Google Gemini API key verified ({'server .env' if using_env else 'local key'}).",
            "models": available[:25],
        }
    except (google_exceptions.Unauthenticated, google_exceptions.PermissionDenied) as err:
        raise ProviderAPIError(
            f"Invalid Google Gemini API key: {err}",
            status_code=401,
            code="invalid_key",
        )
    except google_exceptions.InvalidArgument as err:
        raise ProviderAPIError(
            f"Invalid Google Gemini API key format or argument: {err}",
            status_code=400,
            code="invalid_key",
        )
    except google_exceptions.ResourceExhausted as err:
        raise ProviderAPIError(
            f"Gemini API quota exceeded: {err}",
            status_code=429,
            code="quota_exceeded",
        )
    except Exception as err:
        msg = str(err)
        status = 401 if "API_KEY_INVALID" in msg or "API key not valid" in msg else 400
        code = "invalid_key" if status == 401 else "api_error"
        raise ProviderAPIError(f"Gemini verification failed: {msg}", status_code=status, code=code)


def get_openai_response(key, user_input, model, temperature, max_tokens, system_prompt, history=None):
    client = OpenAI(api_key=key)

    messages = []
    if system_prompt and system_prompt.strip():
        messages.append({"role": "system", "content": system_prompt.strip()})

    for item in _sanitize_history(history):
        messages.append(item)

    messages.append({"role": "user", "content": user_input})

    model_name = (model or "gpt-4o-mini").strip()
    temp = temperature if temperature is not None else 0.7
    tokens = max_tokens if max_tokens is not None else 1024

    params = {
        "model": model_name,
        "messages": messages,
    }

    # Reasoning models (o1/o3/o4/gpt-5) use max_completion_tokens and default temperature
    if model_name.startswith(("o1", "o3", "o4", "gpt-5")):
        params["max_completion_tokens"] = tokens
    else:
        params["temperature"] = temp
        params["max_tokens"] = tokens

    try:
        response = client.chat.completions.create(**params)
        content = response.choices[0].message.content
        return content or ""
    except AuthenticationError as err:
        raise ProviderAPIError(f"Invalid OpenAI API key: {err}", status_code=401, code="invalid_key")
    except RateLimitError as err:
        raise ProviderAPIError(f"OpenAI quota or rate limit exceeded: {err}", status_code=429, code="quota_exceeded")
    except NotFoundError as err:
        raise ProviderAPIError(f"OpenAI model '{model_name}' was not found or is unavailable for this key: {err}", status_code=400, code="model_not_found")
    except BadRequestError as err:
        raise ProviderAPIError(f"OpenAI rejected the request: {err}", status_code=400, code="bad_request")
    except APIConnectionError as err:
        raise ProviderAPIError(f"Network error contacting OpenAI: {err}", status_code=502, code="network_error")


GEMINI_LEGACY_ALIASES = {
    "gemini-1.5-flash": "gemini-3.5-flash-lite",
    "gemini-1.5-flash-latest": "gemini-3.5-flash-lite",
    "gemini-1.5-flash-001": "gemini-3.5-flash-lite",
    "gemini-1.5-flash-002": "gemini-3.5-flash-lite",
    "gemini-1.5-pro": "gemini-3.5-pro",
    "gemini-1.5-pro-latest": "gemini-3.5-pro",
    "gemini-1.5-pro-001": "gemini-3.5-pro",
    "gemini-1.5-pro-002": "gemini-3.5-pro",
    "gemini-pro": "gemini-3.5-flash-lite",
}

GEMINI_PREFERRED_ORDER = [
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.5-pro",
    "gemini-3-flash-preview",
    "gemini-2.5-flash",
    "gemini-2.5-pro",
    "gemini-2.0-flash",
]


def _gemini_model_sort_key(name):
    if name in GEMINI_PREFERRED_ORDER:
        return (0, GEMINI_PREFERRED_ORDER.index(name), name)
    match = re.search(r"gemini-(\d+(?:\.\d+)?)", name)
    version = float(match.group(1)) if match else 0.0
    return (1, -version, name)


def _list_gemini_text_models():
    """Return available Gemini generateContent text models sorted newest-first."""
    available = []
    skip_tokens = ("-tts", "-image", "embedding", "computer-use", "robotics")
    for m in genai.list_models():
        methods = getattr(m, "supported_generation_methods", []) or []
        if "generateContent" not in methods:
            continue
        name = m.name.replace("models/", "")
        low = name.lower()
        if "gemini" in low and not any(tok in low for tok in skip_tokens):
            available.append(name)
    return sorted(set(available), key=_gemini_model_sort_key)


def _extract_suggested_gemini_model(err):
    """Extract recommended replacement model from Google 404 messages if present."""
    match = re.search(r"use\s+models/([a-zA-Z0-9._-]+)", str(err))
    return match.group(1) if match else None


def _run_gemini_call(model_name, generation_config, kwargs, formatted_history, user_input):
    model_instance = genai.GenerativeModel(
        model_name=model_name,
        generation_config=generation_config,
        **kwargs,
    )
    if formatted_history:
        chat = model_instance.start_chat(history=formatted_history)
        return chat.send_message(user_input)
    return model_instance.generate_content(user_input)


def get_gemini_response(key, user_input, model, temperature, max_tokens, system_prompt, history=None, return_model=False):
    genai.configure(api_key=key)

    raw_model = (model or "gemini-3.5-flash-lite").strip()
    model_name = GEMINI_LEGACY_ALIASES.get(raw_model, raw_model)
    generation_config = {
        "temperature": temperature if temperature is not None else 0.7,
        "max_output_tokens": max_tokens if max_tokens is not None else 1024,
    }

    kwargs = {}
    if system_prompt and system_prompt.strip():
        kwargs["system_instruction"] = system_prompt.strip()

    formatted_history = []
    for item in _sanitize_history(history):
        gem_role = "model" if item["role"] == "assistant" else "user"
        formatted_history.append({"role": gem_role, "parts": [item["content"]]})

    try:
        tried = []
        response = None
        last_not_found = None

        try:
            tried.append(model_name)
            response = _run_gemini_call(model_name, generation_config, kwargs, formatted_history, user_input)
        except google_exceptions.NotFound as err:
            last_not_found = err
            suggested = _extract_suggested_gemini_model(err)
            candidates = []
            if suggested:
                candidates.append(suggested)
            candidates.extend(GEMINI_PREFERRED_ORDER)
            try:
                candidates.extend(_list_gemini_text_models())
            except Exception:
                pass

            for candidate in candidates:
                if not candidate or candidate in tried:
                    continue
                tried.append(candidate)
                try:
                    response = _run_gemini_call(candidate, generation_config, kwargs, formatted_history, user_input)
                    model_name = candidate
                    last_not_found = None
                    break
                except google_exceptions.NotFound as retry_err:
                    last_not_found = retry_err
                if len(tried) >= 5:
                    break

            if last_not_found is not None:
                raise last_not_found

        try:
            text = response.text
            if text:
                return (text, model_name) if return_model else text
        except ValueError:
            pass

        # Fallback extraction if response.text raised due to finish_reason/parts
        candidates = getattr(response, "candidates", None) or []
        if candidates:
            parts = getattr(candidates[0].content, "parts", None) or []
            extracted = "".join(getattr(p, "text", "") for p in parts).strip()
            if extracted:
                return (extracted, model_name) if return_model else extracted
            finish_reason = getattr(candidates[0], "finish_reason", "unknown")
            raise ProviderAPIError(
                f"Gemini returned an empty response (finish reason: {finish_reason}).",
                status_code=400,
                code="empty_response",
            )

        raise ProviderAPIError("Gemini returned no candidates.", status_code=502, code="empty_response")

    except ProviderAPIError:
        raise
    except (google_exceptions.Unauthenticated, google_exceptions.PermissionDenied) as err:
        raise ProviderAPIError(f"Invalid Google Gemini API key: {err}", status_code=401, code="invalid_key")
    except google_exceptions.ResourceExhausted as err:
        raise ProviderAPIError(f"Gemini quota or rate limit exceeded: {err}", status_code=429, code="quota_exceeded")
    except google_exceptions.NotFound as err:
        raise ProviderAPIError(
            f"Gemini model '{model_name}' is unavailable. Click 'Verify API Key' in Studio Settings to load models supported by your key: {err}",
            status_code=400,
            code="model_not_found",
        )
    except google_exceptions.InvalidArgument as err:
        raise ProviderAPIError(f"Gemini rejected the request: {err}", status_code=400, code="bad_request")
    except Exception as err:
        msg = str(err)
        if "API_KEY_INVALID" in msg or "API key not valid" in msg:
            raise ProviderAPIError(f"Invalid Google Gemini API key: {msg}", status_code=401, code="invalid_key")
        raise ProviderAPIError(f"Gemini API error: {msg}", status_code=500, code="api_error")


def chatbot_response(
    user_input,
    api_key=None,
    provider="openai",
    model=None,
    temperature=None,
    max_tokens=None,
    system_prompt=None,
    history=None,
    return_meta=False,
):
    if not user_input or not isinstance(user_input, str) or not user_input.strip():
        raise ProviderAPIError("Message input cannot be empty.", status_code=400, code="empty_input")

    provider = (provider or "openai").lower().strip()
    key, using_env = resolve_api_key(provider, api_key)

    used_model = model
    if provider == "openai":
        reply = get_openai_response(key, user_input.strip(), model, temperature, max_tokens, system_prompt, history)
        used_model = (model or "gpt-4o-mini").strip()
    elif provider == "gemini":
        reply, used_model = get_gemini_response(
            key, user_input.strip(), model, temperature, max_tokens, system_prompt, history, return_model=True
        )
    else:
        raise ProviderAPIError(f"Unknown provider: {provider}", status_code=400, code="unknown_provider")

    if return_meta:
        return {"reply": reply, "using_env": using_env, "provider": provider, "model": used_model}
    return reply
