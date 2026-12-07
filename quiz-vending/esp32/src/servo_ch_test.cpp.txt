// SINGLE CHANNEL SERVO TEST — paste this over main.cpp temporarily
// Restore main.cpp when done. No WiFi, no MQTT — servos only.
//
// For CONTINUOUS ROTATION servos (MG90S CR). There is no angle here:
// a pulse means "spin", and stop means "send no pulse at all".
//
// Nothing spins unless you type a command. Boot is silent by design.
//
// Serial monitor @ 115200, send commands + Enter:
//   0..15   spin that channel for the current burst time, then stop
//   r       reverse direction
//   +       burst time +500ms      - burst time -500ms
//   s       spin speed slower      f   spin speed faster
//   x       emergency stop — kill every channel
//   h       hold ch0 PWM pin HIGH (multimeter test only, unplug servo first)
//   ?       show current settings

#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_PWMServoDriver.h>

#define PCA9685_ADDR  0x40
#define SERVO_FREQ    50
#define OSC_FREQ      25000000
#define PWM_FULL_OFF  4096

// Pulse counts at 50Hz (1 count = 4.88us). 307 = 1.5ms = nominal stop.
// Distance from 307 is speed; which side of 307 is direction.
#define STOP_COUNT    307
#define MAX_OFFSET    103    // 307 +/- 103 = 204..410 = 1.0ms..2.0ms

Adafruit_PWMServoDriver pca(PCA9685_ADDR);

int  burstMs   = 5000;  // 5s so any motion is unmissable
int  speedOff  = MAX_OFFSET;  // full speed from the start
bool forward   = true;

// ── Helpers ───────────────────────────────────────────────────────────
void stopAll() {
  for (int ch = 0; ch < 16; ch++) pca.setPWM(ch, 0, PWM_FULL_OFF);
}

void showSettings() {
  int count = STOP_COUNT + (forward ? speedOff : -speedOff);
  Serial.printf("[CFG] dir=%s  speed=%d (count %d, %.2fms)  burst=%dms\n",
                forward ? "FWD" : "REV", speedOff, count,
                count * 20000.0 / 4096.0 / 1000.0, burstMs);
}

void spin(int ch) {
  int count = STOP_COUNT + (forward ? speedOff : -speedOff);
  Serial.printf("[RUN] ch %d  count %d  for %dms ...", ch, count, burstMs);
  pca.setPWM(ch, 0, count);
  delay(burstMs);
  pca.setPWM(ch, 0, PWM_FULL_OFF);
  Serial.println(" stopped");
}

// ── Setup ─────────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  delay(800);
  Serial.println("\n\n=== SINGLE CHANNEL SERVO TEST ===");

  Wire.begin();            // SDA=21, SCL=22
  pca.begin();
  pca.setOscillatorFrequency(OSC_FREQ);
  pca.setPWMFreq(SERVO_FREQ);
  delay(10);

  stopAll();               // silence everything BEFORE anything can move
  Serial.println("[OK] PCA9685 ready — all channels silent");
  showSettings();
  Serial.println("Type a channel number (0-15) and press Enter. 'x' = stop all.");
}

// ── Loop ──────────────────────────────────────────────────────────────
void loop() {
  if (!Serial.available()) return;

  String cmd = Serial.readStringUntil('\n');
  cmd.trim();
  if (cmd.length() == 0) return;

  char c = cmd.charAt(0);

  if (c == 'x') { stopAll(); Serial.println("[STOP] all channels off"); return; }
  if (c == 'h') {
    // Full-ON: drives channel 0's PWM pin solid HIGH. For multimeter testing
    // only — put the meter on ch0's YELLOW row vs GND and expect ~3.3V.
    // Not a valid servo signal; unplug the servo from ch0 first. 'x' releases.
    pca.setPWM(0, 4096, 0);
    Serial.println("[HOLD] ch 0 PWM pin held HIGH — meter yellow row ch0 to GND, expect ~3.3V. 'x' to release");
    return;
  }
  if (c == 'r') { forward = !forward; showSettings(); return; }
  if (c == '?') { showSettings(); return; }
  if (c == '+') { burstMs = min(burstMs + 500, 20000); showSettings(); return; }
  if (c == '-') { burstMs = max(burstMs - 500, 500);  showSettings(); return; }
  if (c == 'f') { speedOff = min(speedOff + 20, MAX_OFFSET); showSettings(); return; }
  if (c == 's') { speedOff = max(speedOff - 20, 10);          showSettings(); return; }

  if (isDigit(c)) {
    int ch = cmd.toInt();
    if (ch < 0 || ch > 15) { Serial.println("[ERR] channel must be 0-15"); return; }
    spin(ch);
    return;
  }

  Serial.printf("[ERR] unknown command '%s'\n", cmd.c_str());
}
