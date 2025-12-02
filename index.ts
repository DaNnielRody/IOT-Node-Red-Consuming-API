import express from "express";

const app = express();
app.use(express.json());

interface Data {
  timestamp: string;
  device: string;
  temperature: string;
  humidity: string;
  pressure: string;
}

interface DHTData {
  temperature: string;
  humidity: string;
  pressure: string;
}

function createFakeHex(
  temperature: number,
  humidity: number,
  pressure: number
): string {
  const buffer = Buffer.alloc(12);

  buffer.writeFloatLE(temperature, 0);
  buffer.writeFloatLE(humidity, 4);
  buffer.writeFloatLE(pressure, 8);

  return buffer.toString("hex").toUpperCase();
}

function decodeHexData(hexData: string): DHTData | null {
  try {
    const cleanHex = hexData.replace(/\s/g, "");

    if (cleanHex.length !== 24) {
      throw new Error(
        `HexData deve ter 24 caracteres (12 bytes), recebido: ${cleanHex.length}`
      );
    }

    const buffer = Buffer.from(cleanHex, "hex");

    const temperature = buffer.readFloatLE(0);
    const humidity = buffer.readFloatLE(4);
    const pressure = buffer.readFloatLE(8);

    const formattedData: DHTData = {
      temperature: `${temperature.toFixed(2)} °C`,
      humidity: `${humidity.toFixed(2)} %`,
      pressure: `${pressure.toFixed(2)} hPa`,
    };

    return formattedData;
  } catch (error) {
    console.error("Erro ao decodificar hexData:", error);
    return null;
  }
}

app.get("/data", async (_, res) => {
  const data = await fetch("https://callback-iot.up.railway.app/data");
  const dataJson = await data.json();
  console.log("Dados recebidos: ", dataJson.slice(-2));
  const processedData = dataJson.slice(-2).map((entry: Data) => {
    const temperature = parseFloat(entry.temperature);
    const humidity = parseFloat(entry.humidity);
    const pressure = parseFloat(entry.pressure);

    const hexGenerated = createFakeHex(temperature, humidity, pressure);
    const parsed = decodeHexData(hexGenerated);

    return {
      timestamp: entry.timestamp,
      device: entry.device,
      hex_data_simulated: hexGenerated,
      decoded_values: parsed,
    };
  });

  console.log("Dados processados: ", processedData);

  res.json(processedData);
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
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ temperature, humidity, pressure }),
  });
  console.log("Resposta do Node-RED: ", response);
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
