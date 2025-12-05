import express from "express";

const app = express();
app.use(express.json());

interface Data {
  timestamp: string;
  device: string;
  hexData?: string;
}

interface DHTData {
  temperature: string;
  humidity: string;
  pressure: string;
}

function decodeHexData(hexData: string): DHTData | null {
  try {
    const cleanHex = hexData.replace(/\s/g, "");

    if (cleanHex.length !== 24) {
      throw new Error(
        `hexData deve ter 24 caracteres (12 bytes), recebido: ${cleanHex.length}`
      );
    }

    const buffer = Buffer.from(cleanHex, "hex");

    const temperature = buffer.readFloatLE(0);
    const humidity = buffer.readFloatLE(4);
    const pressure = buffer.readFloatLE(8);

    return {
      temperature: `${temperature.toFixed(2)} °C`,
      humidity: `${humidity.toFixed(2)} %`,
      pressure: `${pressure.toFixed(2)} hPa`,
    };
  } catch (error) {
    console.error("Erro ao decodificar hexData:", error);
    return null;
  }
}

app.get("/data", async (_, res) => {
  const response = await fetch("https://callback-iot.up.railway.app/data");
  const json = await response.json();

  const lastEntriesWithHex = json
    .filter((entry: Data) => entry.hexData)
    .slice(-2);

  console.log("Entradas com hexData:", lastEntriesWithHex);

  const processed = lastEntriesWithHex.map((entry: Data) => {
    const decoded = decodeHexData(entry.hexData!);

    return {
      timestamp: entry.timestamp,
      device: entry.device,
      hexData_original: entry.hexData,
      decoded_values: decoded,
    };
  });

  console.log("Decodificado:", processed);
  res.json(processed);
});

app.post("/visualize", async (req, res) => {
  const { temperature, humidity, pressure } = req.body;
  console.log("Recebendo dados do backend: ", {
    temperature,
    humidity,
    pressure,
  });

  const response = await fetch("http://localhost:1880/sensor-data", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ temperature, humidity, pressure }),
  });

  const responseJson = await response.json();

  res.send({
    status: response.status,
    statusText: response.statusText,
    body: responseJson,
  });
});

app.listen(3000, () => {
  console.log("Server is running on port 3000");
});
