import React, { useState } from "react";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { Button } from "@/components/ui/Button"; // ✅ lowercase 'button'
import { useProductStore } from "@/store/productStore";

const PaintStockUploader = ({ onExtracted }) => {
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState("add");
  const [loading, setLoading] = useState(false);
  const { products } = useProductStore();

  // ✅ Initialize Gemini AI
  const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY || "");

  const toBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const normalize = (value) => String(value || "").trim().toLowerCase();

  const handleExtract = async () => {
    if (!file) return alert("📸 Please upload an image first!");
    setLoading(true);

    const models = ["gemini-1.5-flash"];

    for (let i = 0; i < models.length; i++) {
      try {
        console.log(`🔍 Trying model: ${models[i]}`);
        const model = genAI.getGenerativeModel({ model: models[i] });
        const imageBase64 = await toBase64(file);

        const prompt = `
          Extract paint numbers and their corresponding Gallon, Quarter, Drum, and Dabi quantities
          from this paint dispatch sheet image.
          Respond ONLY in JSON format like:
          [
            {"paint_number": "3011", "gallon": 12, "quarter": 6, "drum": 0, "dabi": 0}
          ]
        `;

        const result = await model.generateContent([
          {
            inlineData: {
              mimeType: file.type,
              data: imageBase64.split(",")[1],
            },
          },
          prompt,
        ]);

        const text = result.response.text();
        console.log("🧾 Extracted Raw Response:", text);

        const jsonMatch = text.match(/\[[\s\S]*\]/);
        const extractedData = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

        console.log("✅ Extracted Parsed Data:", extractedData);

        if (!extractedData.length) {
          alert("⚠️ No paint data detected. Try another image or adjust lighting.");
          return;
        }

        // ✅ Format data for inventory update
        const formattedData = extractedData.flatMap((item) => {
          const result = [];

          if (item.gallon && item.gallon > 0)
            result.push({ paint_number: String(item.paint_number), sub_category: "Gallon", inventory_stock: item.gallon });

          if (item.quarter && item.quarter > 0)
            result.push({ paint_number: String(item.paint_number), sub_category: "Quarter", inventory_stock: item.quarter });

          if (item.drum && item.drum > 0)
            result.push({ paint_number: String(item.paint_number), sub_category: "Drum", inventory_stock: item.drum });

          if (item.dabi && item.dabi > 0)
            result.push({ paint_number: String(item.paint_number), sub_category: "Dabi", inventory_stock: item.dabi });

          // 🧠 Optional fallback: treat paint 3101 as Dabi if missing
          if (!item.dabi && item.paint_number === "3101" && item.gallon && item.gallon > 0) {
            result.push({ paint_number: "3101", sub_category: "Dabi", inventory_stock: item.gallon });
          }

          return result;
        });

        console.log("📦 Formatted for Inventory Update:", formattedData);

        // ✅ Find matching paints in DB (by paint_number + sub_category)
        const validPaints = formattedData.filter((item) =>
          products.some(
            (p) =>
              normalize(p.paint_number) === normalize(item.paint_number) &&
              normalize(p.sub_category) === normalize(item.sub_category)
          )
        );

        console.log("🧩 DB Products Sample:", products.slice(0, 5));

        // ✅ Log missing paints for debugging
        const missingPaints = formattedData.filter(
          (item) =>
            !products.some(
              (p) =>
                normalize(p.paint_number) === normalize(item.paint_number) &&
                normalize(p.sub_category) === normalize(item.sub_category)
            )
        );

        if (missingPaints.length > 0) {
          console.warn("⚠️ Paint numbers not found in DB:", missingPaints);
        }

        if (validPaints.length > 0) {
          console.log("✅ Valid Paints Found:", validPaints);
          alert(`✅ Data extracted successfully using ${models[i]}`);
          onExtracted(validPaints, mode);
          return;
        } else {
          alert("⚠️ No matching paint numbers found in your database.");
        }
      } catch (err) {
        console.error(`❌ Model ${models[i]} failed:`, err);
        if (i === models.length - 1) {
          alert("❌ All models failed. Please try again later.");
        }
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="p-6 border border-gray-200 rounded-2xl shadow-sm bg-white flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-gray-800">
        🧾 Upload Paint Dispatch Sheet
      </h2>

      {/* File Upload */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-gray-600">Select image file:</label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files[0])}
          className="block w-full text-sm text-gray-800 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary p-2"
        />
        {file && <p className="text-sm text-green-700 mt-1">✅ {file.name} selected</p>}
      </div>

      {/* Mode Selection */}
      <div className="flex items-center gap-6 mt-2">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            value="add"
            checked={mode === "add"}
            onChange={() => setMode("add")}
            className="text-primary focus:ring-primary"
          />
          <span className="text-sm text-gray-700">Add to existing</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            value="override"
            checked={mode === "override"}
            onChange={() => setMode("override")}
            className="text-primary focus:ring-primary"
          />
          <span className="text-sm text-gray-700">Override existing</span>
        </label>
      </div>

      {/* Extract Button */}
      <div className="mt-4">
        <Button
          disabled={loading}
          onClick={handleExtract}
          className="w-full py-2 text-base font-semibold"
        >
          {loading ? "⏳ Extracting..." : "🚀 Extract Data"}
        </Button>
      </div>
    </div>
  );
};

export default PaintStockUploader;
