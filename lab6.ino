#include "DHT.h"
#include "WiFi.h"
#include <WiFiClientSecure.h>
#include <Wire.h>
#include <HTTPClient.h>
#include <LiquidCrystal_I2C.h>
#include <ArduinoJson.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);

#define ledRed 13
#define ledBlue 14
#define BUZZER_PIN 32

const char* endpoint = "https://192.168.0.159:3000/data";

const char* ssid = "Wokwi-GUEST";
const char* password = "";

#define DHTPIN 19
#define DHTTYPE DHT22 
DHT dht(DHTPIN, DHTTYPE);

void conectarWifi() {
  WiFi.begin(ssid, password);
  Serial.println("Conectando...");
  while (WiFi.status() != WL_CONNECTED){
    Serial.print(".");
    delay(2000);
  }
  Serial.println("Wifi conectado");
}

void setup() {
  Serial.begin(115200);
  dht.begin();
  conectarWifi();
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("Bem-vindo!");
  lcd.setCursor(0, 1);
  tone(BUZZER_PIN, 262, 250);
  pinMode(ledRed, OUTPUT);
  pinMode(ledBlue, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
}

void loop() {

  float temp = 0.0; 

  HTTPClient http;
  WiFiClient client;
  http.begin(client, endpoint);

  int httpCode = http.GET();

  if (httpCode == 200) {
    String response = http.getString();
    Serial.println("Resposta do endpoint: " + response);

    DynamicJsonDocument doc(2048); 
    DeserializationError error = deserializeJson(doc, response);

    if (!error) {
      JsonArray array = doc.as<JsonArray>();
      
      if (array.size() > 0) {
        JsonObject latest = array[array.size() - 1];
        temp = latest["temperature"].as<float>(); 
        Serial.println("Temperatura processada: " + String(temp));
      } else {
        Serial.println("Nenhum dado recebido no array JSON.");
      }
    }
    else {
      Serial.print("Erro ao parsear JSON: ");
      Serial.println(error.c_str());
    }
  } else {
    Serial.println("Texto de erro:" + http.errorToString(httpCode));
    Serial.println("Erro na requisicao HTTP");
  }

  http.end();

  if (temp > 30.0) {
    digitalWrite(ledRed, HIGH);
    digitalWrite(ledBlue, LOW);
    tone(BUZZER_PIN, 1000);
  } else {
    digitalWrite(ledRed, LOW);
    digitalWrite(ledBlue, HIGH);
    noTone(BUZZER_PIN);
  }

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Temperatura:");
  lcd.setCursor(0, 1);
  lcd.print(String(temp) + " C");

  delay(2000);
}
