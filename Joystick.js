import React, { useRef, useState } from "react";
import { View, PanResponder, StyleSheet } from "react-native";

const R = 55;

export default function Joystick({ g }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gs) => {
        let dx = gs.dx, dy = gs.dy;
        const d = Math.hypot(dx, dy);
        if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
        setKnob({ x: dx, y: dy });
        g.joy.x = dx / R;
        g.joy.y = -dy / R; // yuqoriga = oldinga
      },
      onPanResponderRelease: () => { setKnob({ x: 0, y: 0 }); g.joy.x = 0; g.joy.y = 0; },
      onPanResponderTerminate: () => { setKnob({ x: 0, y: 0 }); g.joy.x = 0; g.joy.y = 0; },
    })
  ).current;

  return (
    <View style={styles.base} {...pan.panHandlers}>
      <View style={[styles.knob, { transform: [{ translateX: knob.x }, { translateY: knob.y }] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    position: "absolute", left: 28, bottom: 40, width: 150, height: 150, borderRadius: 75,
    backgroundColor: "rgba(255,255,255,0.22)", borderWidth: 2, borderColor: "rgba(255,255,255,0.5)",
    alignItems: "center", justifyContent: "center",
  },
  knob: { width: 64, height: 64, borderRadius: 32, backgroundColor: "rgba(255,255,255,0.75)" },
});
