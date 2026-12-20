import React, { useRef, useState, useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet, PanResponder, Animated, StatusBar } from "react-native";
import { Canvas } from "@react-three/fiber/native";
import { BIOMES } from "./src/biomes";
import Scene, { buildLayout } from "./src/World";
import Joystick from "./src/Joystick";

export default function App() {
  const [bi, setBi] = useState(0);
  const [ui, setUi] = useState({ stage: 0, items: 0, lit: 0, near: false });
  const [toast, setToast] = useState(null);
  const [dialog, setDialog] = useState(null);
  const fade = useRef(new Animated.Value(0)).current;

  // O'yinning o'zgaruvchan holati (har kadrda ishlatiladi, shuning uchun ref)
  const g = useRef({
    stage: 0, // 0: suhbat, 1: to'plash, 2: chiroqlar, 3: qaytish, 4: portal
    collected: [], lit: [],
    joy: { x: 0, y: 0 },
    camAng: 0,
    pos: { x: 0, y: 0, z: 0, ang: 0 },
    near: false, paused: false,
  }).current;

  const biome = BIOMES[bi];
  const layout = useMemo(() => buildLayout(biome), [bi]);

  g.sync = (msg) => {
    setUi({
      stage: g.stage,
      items: g.collected.filter(Boolean).length,
      lit: g.lit.filter(Boolean).length,
      near: g.near,
    });
    if (msg) {
      setToast(msg);
      clearTimeout(g.tt);
      g.tt = setTimeout(() => setToast(null), 2600);
    }
  };

  g.onPortal = () => {
    Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true }).start(() => {
      const next = (bi + 1) % BIOMES.length;
      Object.assign(g, { stage: 0, collected: [], lit: [], near: false, camAng: 0 });
      g.pos.x = 0; g.pos.y = 0; g.pos.z = 0; g.pos.ang = 0;
      g.joy.x = 0; g.joy.y = 0;
      setBi(next);
      setUi({ stage: 0, items: 0, lit: 0, near: false });
      setTimeout(() => {
        g.paused = false;
        Animated.timing(fade, { toValue: 0, duration: 800, useNativeDriver: true }).start();
        g.sync("🌍 " + BIOMES[next].name);
      }, 400);
    });
  };

  // Kamerani o'ng tomonni surib aylantirish
  const look = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => { g.camStart = g.camAng; },
      onPanResponderMove: (_, gs) => { g.camAng = g.camStart - gs.dx * 0.008; },
    })
  ).current;

  const talk = () => {
    g.paused = true; g.joy.x = 0; g.joy.y = 0;
    const lines = biome.story[g.stage];
    setDialog({ lines: lines || [biome.hint[g.stage]], i: 0, stage: g.stage, story: !!lines });
  };

  const next = () => {
    if (dialog.i < dialog.lines.length - 1) { setDialog({ ...dialog, i: dialog.i + 1 }); return; }
    const d = dialog;
    setDialog(null);
    g.paused = false;
    if (d.story && g.stage === d.stage) {
      g.stage = d.stage === 0 ? 1 : 4;
      g.sync(d.stage === 0 ? "Vazifa boshlandi!" : "Portal ochildi ✨");
    }
  };

  const questText = () => {
    const n = biome.itemCount;
    switch (ui.stage) {
      case 0: return `${biome.npc.name} bilan gaplash`;
      case 1: return `${biome.itemPlural[0].toUpperCase() + biome.itemPlural.slice(1)} top (${ui.items}/${n})`;
      case 2: return `Chiroqlarni yoq (${ui.lit}/3)`;
      case 3: return `${biome.npc.name} oldiga qayt`;
      default: return "Porlayotgan portalga kir";
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: biome.sky }}>
      <StatusBar hidden />
      <View style={StyleSheet.absoluteFill}>
        <Canvas style={{ flex: 1 }} camera={{ fov: 60, near: 0.1, far: 200, position: [0, 5, 8] }} dpr={[1, 1.5]}>
          <Scene key={bi} biome={biome} layout={layout} g={g} />
        </Canvas>
      </View>

      <View style={styles.lookPad} {...look.panHandlers} />
      <Joystick g={g} />

      <View style={styles.quest} pointerEvents="none">
        <Text style={styles.place}>📍 {biome.name}</Text>
        <Text style={styles.questText}>{questText()}</Text>
      </View>

      {toast && (
        <View style={styles.toast} pointerEvents="none">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      {ui.near && !dialog && (
        <TouchableOpacity style={styles.talkBtn} onPress={talk}>
          <Text style={styles.talkText}>💬 Gaplashish</Text>
        </TouchableOpacity>
      )}

      {dialog && (
        <View style={styles.dialog}>
          <Text style={styles.dName}>{biome.npc.name}</Text>
          <Text style={styles.dText}>{dialog.lines[dialog.i]}</Text>
          <TouchableOpacity style={styles.dBtn} onPress={next}>
            <Text style={styles.dBtnText}>Davom ›</Text>
          </TouchableOpacity>
        </View>
      )}

      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#fff", opacity: fade }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  lookPad: { position: "absolute", right: 0, top: 0, bottom: 0, width: "55%" },
  quest: {
    position: "absolute", top: 36, left: 16, backgroundColor: "rgba(20,30,50,0.55)",
    paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, maxWidth: "70%",
  },
  place: { color: "#bfe3ff", fontSize: 12, fontWeight: "600" },
  questText: { color: "#fff", fontSize: 15, fontWeight: "700", marginTop: 2 },
  toast: { position: "absolute", top: 110, alignSelf: "center", backgroundColor: "rgba(0,0,0,0.6)", paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20 },
  toastText: { color: "#fff", fontSize: 15, fontWeight: "600" },
  talkBtn: { position: "absolute", right: 28, bottom: 70, backgroundColor: "#ffb84a", paddingVertical: 14, paddingHorizontal: 22, borderRadius: 30, elevation: 4 },
  talkText: { color: "#3a2500", fontSize: 17, fontWeight: "800" },
  dialog: { position: "absolute", left: 16, right: 16, bottom: 24, backgroundColor: "rgba(255,255,255,0.96)", borderRadius: 20, padding: 18 },
  dName: { color: "#8a5acb", fontWeight: "800", fontSize: 14, marginBottom: 6 },
  dText: { color: "#222", fontSize: 17, lineHeight: 24 },
  dBtn: { alignSelf: "flex-end", marginTop: 12, backgroundColor: "#4aa3df", paddingVertical: 8, paddingHorizontal: 18, borderRadius: 16 },
  dBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
