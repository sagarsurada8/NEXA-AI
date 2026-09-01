import os
from dotenv import load_dotenv
from openai import OpenAI
import google.generativeai as genai

# Load environment variables
load_dotenv()

def get_openai_response(api_key, user_input, model, temperature, max_tokens, system_prompt):
    # Fallback to env API key if not provided
    key = api_key or os.getenv("OPENAI_API_KEY")
    if not key:
        raise ValueError("OpenAI API Key is missing. Please configure it in Settings.")
    
    client = OpenAI(api_key=key)
    
    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": user_input})
    
    # Defaults
    model_name = model or "gpt-3.5-turbo"
    temp = temperature if temperature is not None else 0.7
    tokens = max_tokens if max_tokens is not None else 1000
    
    response = client.chat.completions.create(
        model=model_name,
        messages=messages,
        temperature=temp,
        max_tokens=tokens
    )
    return response.choices[0].message.content

def get_gemini_response(api_key, user_input, model, temperature, max_tokens, system_prompt):
    key = api_key or os.getenv("GEMINI_API_KEY")
    if not key:
        raise ValueError("Gemini API Key is missing. Please configure it in Settings.")
    
    genai.configure(api_key=key)
    
    # Map models: gemini-1.5-flash is default, gemini-1.5-pro is standard
    model_name = model or "gemini-1.5-flash"
    
    generation_config = {
        "temperature": temperature if temperature is not None else 0.7,
        "max_output_tokens": max_tokens if max_tokens is not None else 1000,
    }
    
    kwargs = {}
    if system_prompt:
        kwargs["system_instruction"] = system_prompt
        
    model_instance = genai.GenerativeModel(
        model_name=model_name, 
        generation_config=generation_config, 
        **kwargs
    )
    
    response = model_instance.generate_content(user_input)
    return response.text

def chatbot_response(user_input, api_key=None, provider="openai", model=None, temperature=None, max_tokens=None, system_prompt=None):
    if not user_input or not user_input.strip():
        raise ValueError("Message input cannot be empty.")
        
    provider = (provider or "openai").lower()
    
    if provider == "openai":
        return get_openai_response(api_key, user_input, model, temperature, max_tokens, system_prompt)
    elif provider == "gemini":
        return get_gemini_response(api_key, user_input, model, temperature, max_tokens, system_prompt)
    else:
        raise ValueError(f"Unknown provider: {provider}")
