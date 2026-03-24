import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(request) {
  try {
    // 1. Get the data sent from the Zustand store
    const data = await request.json();

    // 2. Define the path to your JSON file
    // Note: In production, writing to the 'public' folder is not persistent 
    // (changes disappear on redeploy). For local dev, this works fine.
    const filePath = path.join(process.cwd(), 'public', 'products.json');

    // 3. Write the file
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));

    return NextResponse.json({ message: 'Success' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to write file' }, { status: 500 });
  }
}