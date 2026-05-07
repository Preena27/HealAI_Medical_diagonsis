const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export async function readPrescription(imageBase64: string, language: string): Promise<string> {
    const response = await fetch(`${API_URL}/prescription`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_base64: imageBase64, language }),
    });
    const data = await response.json();
    return data.reply;
}

export function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}