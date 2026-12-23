import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { EQUIPMENT_OPTIONS, EXERCISES, MUSCLE_GROUPS } from '../data/ascendData';

export default function BodyMapScreen({ equipment, onOpenCounter, onLogActivity }) {
  const [side, setSide] = useState('Front');
  const [activeMuscle, setActiveMuscle] = useState('chest');

  const sideMuscles = Object.entries(MUSCLE_GROUPS).filter(([, m]) => m.side === side);
  const selectedId =
    MUSCLE_GROUPS[activeMuscle]?.side === side ? activeMuscle : sideMuscles[0][0];
  const sel = MUSCLE_GROUPS[selectedId];

  const fillFor = (id) => (selectedId === id ? '#B6FF2E' : '#2C3647');

  const allEx = sel.exerciseIds
    .map((id) => EXERCISES.find((e) => e.id === id))
    .filter(Boolean);
  const matched = allEx.filter((e) => e.requires.every((eq) => equipment.includes(eq)));
  const shown = matched.length ? matched : allEx;

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
      <View style={styles.rowBetween}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>INTERACTIVE ANATOMY</Text>
          <Text style={styles.title}>Muscle Body Map</Text>
        </View>
        <View style={styles.seg}>
          {['Front', 'Back'].map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.segBtn, side === s && styles.segActive]}
              onPress={() => setSide(s)}
            >
              <Text style={[styles.segText, side === s && styles.segTextActive]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* SVG Body Map */}
      <View style={[styles.card, { alignItems: 'center' }]}>
        <Svg width={220} height={400} viewBox="0 0 240 460">
          <Circle cx="120" cy="40" r="22" fill="#1B212C" stroke="#2C3545" strokeWidth="1.5" />
          <Rect x="108" y="60" width="24" height="16" rx="6" fill="#1B212C" stroke="#2C3545" strokeWidth="1.5" />
          <Path d="M84 80 L156 80 L152 246 L88 246 Z" fill="#1B212C" stroke="#2C3545" strokeWidth="1.5" />

          {side === 'Front' ? (
            <>
              <Ellipse cx="72" cy="98" rx="19" ry="20" fill={fillFor('front_delts')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('front_delts')} />
              <Ellipse cx="168" cy="98" rx="19" ry="20" fill={fillFor('front_delts')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('front_delts')} />
              <Path d="M86 86 Q104 82 118 90 L118 126 Q98 130 85 118 Z" fill={fillFor('chest')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('chest')} />
              <Path d="M154 86 Q136 82 122 90 L122 126 Q142 130 155 118 Z" fill={fillFor('chest')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('chest')} />
              <Rect x="53" y="122" width="22" height="46" rx="11" fill={fillFor('biceps')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('biceps')} />
              <Rect x="165" y="122" width="22" height="46" rx="11" fill={fillFor('biceps')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('biceps')} />
              <Path d="M51 174 L72 174 L65 236 Q56 242 48 234 Z" fill={fillFor('forearms')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('forearms')} />
              <Path d="M168 174 L189 174 L192 234 Q184 242 175 236 Z" fill={fillFor('forearms')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('forearms')} />
              <Rect x="103" y="133" width="34" height="74" rx="8" fill={fillFor('abs')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('abs')} />
              <Path d="M84 128 L100 135 L100 206 L88 214 Z" fill={fillFor('obliques')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('obliques')} />
              <Path d="M156 128 L140 135 L140 206 L152 214 Z" fill={fillFor('obliques')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('obliques')} />
              <Path d="M86 226 L116 226 L113 336 Q98 342 84 328 Z" fill={fillFor('quads')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('quads')} />
              <Path d="M124 226 L154 226 L156 328 Q142 342 127 336 Z" fill={fillFor('quads')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('quads')} />
              <Path d="M85 348 L112 348 L106 432 Q94 438 86 426 Z" fill={fillFor('calves')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('calves')} />
              <Path d="M128 348 L155 348 L154 426 Q146 438 134 432 Z" fill={fillFor('calves')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('calves')} />
            </>
          ) : (
            <>
              <Path d="M96 68 L144 68 L156 96 L120 112 L84 96 Z" fill={fillFor('traps')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('traps')} />
              <Ellipse cx="72" cy="98" rx="19" ry="20" fill={fillFor('rear_delts')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('rear_delts')} />
              <Ellipse cx="168" cy="98" rx="19" ry="20" fill={fillFor('rear_delts')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('rear_delts')} />
              <Path d="M94 98 L120 112 L146 98 L144 146 L96 146 Z" fill={fillFor('upper_back')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('upper_back')} />
              <Path d="M84 114 L98 142 L102 198 L88 188 Z" fill={fillFor('lats')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('lats')} />
              <Path d="M156 114 L142 142 L138 198 L152 188 Z" fill={fillFor('lats')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('lats')} />
              <Rect x="53" y="122" width="22" height="48" rx="11" fill={fillFor('triceps')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('triceps')} />
              <Rect x="165" y="122" width="22" height="48" rx="11" fill={fillFor('triceps')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('triceps')} />
              <Path d="M51 174 L72 174 L65 236 Q56 242 48 234 Z" fill={fillFor('forearms')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('forearms')} />
              <Path d="M168 174 L189 174 L192 234 Q184 242 175 236 Z" fill={fillFor('forearms')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('forearms')} />
              <Rect x="101" y="150" width="38" height="48" rx="8" fill={fillFor('lower_back')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('lower_back')} />
              <Path d="M84 202 L118 202 L118 250 Q94 258 84 242 Z" fill={fillFor('glutes')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('glutes')} />
              <Path d="M122 202 L156 202 L156 242 Q146 258 122 250 Z" fill={fillFor('glutes')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('glutes')} />
              <Path d="M85 258 L116 258 L113 338 Q98 344 85 330 Z" fill={fillFor('hamstrings')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('hamstrings')} />
              <Path d="M124 258 L155 258 L155 330 Q142 344 127 338 Z" fill={fillFor('hamstrings')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('hamstrings')} />
              <Path d="M85 348 L112 348 L106 432 Q94 438 86 426 Z" fill={fillFor('calves')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('calves')} />
              <Path d="M128 348 L155 348 L154 426 Q146 438 134 432 Z" fill={fillFor('calves')} stroke="#11151C" strokeWidth="2" onPress={() => setActiveMuscle('calves')} />
            </>
          )}
        </Svg>

        <View style={styles.chipWrap}>
          {sideMuscles.map(([id, m]) => (
            <TouchableOpacity
              key={id}
              style={[styles.chip, selectedId === id && styles.chipActive]}
              onPress={() => setActiveMuscle(id)}
            >
              <Text style={[styles.chipText, selectedId === id && styles.chipTextActive]}>
                {m.name.split(' ')[0]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Muscle Info & Matched Workouts */}
      <View style={styles.card}>
        <Text style={styles.eyebrow}>{sel.side.toUpperCase()} MUSCLE GROUP</Text>
        <Text style={styles.title}>{sel.name}</Text>
        <Text style={styles.sub}>{sel.role}</Text>
        <View style={styles.tipBox}>
          <Text style={styles.tipText}>{sel.tip}</Text>
        </View>

        <View style={styles.rowBetween}>
          <Text style={styles.heading}>Matched Exercises</Text>
          <Text style={styles.badge}>
            {matched.length ? `${matched.length} for your gear` : 'All shown'}
          </Text>
        </View>

        {shown.map((ex) => {
          const eq = ex.requires.length
            ? ex.requires.map((id) => EQUIPMENT_OPTIONS.find((o) => o.id === id)?.label || id).join(', ')
            : 'Bodyweight';
          return (
            <View key={ex.id} style={styles.exRow}>
              <View style={styles.rowBetween}>
                <Text style={styles.exName}>{ex.name}</Text>
                <Text style={styles.eqBadge}>{eq}</Text>
              </View>
              <Text style={styles.sub}>{ex.cue}</Text>
              <View style={styles.btnRow}>
                {ex.fatigueName && (
                  <TouchableOpacity style={styles.ghostBtn} onPress={() => onOpenCounter(ex.fatigueName)}>
                    <Text style={[styles.ghostBtnText, { color: '#B6FF2E' }]}>Track in Counter →</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.ghostBtn} onPress={() => onLogActivity(1)}>
                  <Text style={styles.ghostBtnText}>Log Set (+Streak)</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12, paddingBottom: 40 },
  card: { backgroundColor: '#151A23', borderColor: '#232A37', borderWidth: 1, borderRadius: 16, padding: 15, gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  eyebrow: { color: '#667085', fontSize: 10, fontWeight: '700', letterSpacing: 1.2 },
  title: { color: '#F3F6FA', fontSize: 19, fontWeight: '800' },
  heading: { color: '#F3F6FA', fontSize: 15, fontWeight: '800' },
  sub: { color: '#98A2B3', fontSize: 12, lineHeight: 18 },
  seg: { flexDirection: 'row', backgroundColor: '#151A23', borderColor: '#232A37', borderWidth: 1, borderRadius: 10, padding: 3 },
  segBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 7 },
  segActive: { backgroundColor: '#252C3A' },
  segText: { color: '#98A2B3', fontSize: 12, fontWeight: '700' },
  segTextActive: { color: '#F3F6FA' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 10 },
  chip: { backgroundColor: '#0E1218', borderColor: '#232A37', borderWidth: 1, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6 },
  chipActive: { backgroundColor: 'rgba(182, 255, 46, 0.14)', borderColor: 'rgba(182, 255, 46, 0.45)' },
  chipText: { color: '#98A2B3', fontSize: 12, fontWeight: '600' },
  chipTextActive: { color: '#B6FF2E' },
  tipBox: { backgroundColor: 'rgba(45, 212, 191, 0.08)', borderLeftColor: '#2DD4BF', borderLeftWidth: 3, borderRadius: 8, padding: 10 },
  tipText: { color: '#98A2B3', fontSize: 12, lineHeight: 17 },
  badge: { backgroundColor: 'rgba(45, 212, 191, 0.14)', color: '#2DD4BF', fontSize: 11, fontWeight: '700', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  exRow: { backgroundColor: '#0E1218', borderColor: '#232A37', borderWidth: 1, borderRadius: 12, padding: 12, gap: 6 },
  exName: { color: '#F3F6FA', fontSize: 14, fontWeight: '700', flex: 1 },
  eqBadge: { color: '#2DD4BF', fontSize: 11, fontWeight: '700' },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  ghostBtn: { backgroundColor: '#151A23', borderColor: '#232A37', borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  ghostBtnText: { color: '#98A2B3', fontSize: 12, fontWeight: '700' },
});
