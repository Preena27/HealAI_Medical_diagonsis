const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export async function getMedicineInfo(medicineName: string, language: string): Promise<string> {
    const response = await fetch(`${API_URL}/medicine`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ medicine: medicineName, language }),
    });
    const data = await response.json();
    return data.reply;
}