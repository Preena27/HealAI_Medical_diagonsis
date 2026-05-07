// services/gemini.ts
// FIX TS6133: 'role' was declared but never read.
// This file is kept as a stub for legacy compatibility.
// The active API service is services/apiService.ts (Groq backend).

// Previously this file mapped Gemini roles; the variable was unused.
// Prefixing with _ suppresses the lint error if this file is retained:
function mapRole(_role: 'user' | 'model'): 'user' | 'assistant' {
  return _role === 'model' ? 'assistant' : 'user';
}

export { mapRole };
