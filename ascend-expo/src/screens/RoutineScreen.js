import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, Vibration, View } from 'react-native';
import { EQUIPMENT_OPTIONS, EXERCISES, ROUTINES } from '../data/ascendData';

const GOALS = ['hypertrophy', 'strength', 'endurance', 'calisthenics'];
const LEVELS = ['beginner', 'intermediate', 'advanced'];

function dayToCategories(dayFocus) {
  if (dayFocus === 'Push' || dayFocus === 'Push Skill') return ['Push', 'Core'];
  if (dayFocus === 'Pull' || dayFocus === 'Pull Skill') return ['Pull', 'Core'];
  if (dayFocus === 'Legs') return ['Legs', 'Core'];
  if (dayFocus === 'Upper') return ['Push', 'Pull'];
  if (dayFocus === 'Lower' || dayFocus === 'Core & Legs') return ['Legs', 'Core'];
  if (dayFocus === 'Fat Loss HIIT' || dayFocus === 'Zone 2 / LISS') return ['Cardio', 'Core'];
  return ['Push', 'Pull', 'Legs', 'Core'];
}

function prescription(goal, level) {
  if (goal === 'strength') return level === 'beginner' ? '4 × 5–6' : '5 × 4–6';
  if (goal === 'endurance') return level === 'beginner' ? '3 × 15' : '4 × 18–25';
  if (goal === 'calisthenics') return '4 × 6–12';
  return level === 'beginner' ? '3 × 10–12' : '4 × 8–12';
}

function formatTime(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

export default function RoutineScreen({ state, onUpdate, onCompleteWorkout, onOpenCounter }) {
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [swaps, setSwaps] = useState({});

  // HIIT timer state
  const [workSec, setWorkSec] = useState('40');
  const [restSec, setRestSec] = useState('20');
  const [rounds, setRounds] = useState('8');
  const [hiitRunning, setHiitRunning] = useState(false);
  const [hiitPhase, setHiitPhase] = useState('work');
  const [hiitRound, setHiitRound] = useState(0);
  const [hiitLeft, setHiitLeft] = useState(40);

  const activeRoutine = ROUTINES.find((r) => r.id === state.routineId) || ROUTINES[0];
  const dayFocus = activeRoutine.days.includes(state.dayFocus) ? state.dayFocus : activeRoutine.days[0];

  const hasGear = (ex) => ex.requires.every((eq) => state.equipment.includes(eq));

  const pool = useMemo(() => {
    const cats = dayToCategories(dayFocus);
    return EXERCISES.filter((ex) => cats.includes(ex.category) && hasGear(ex));
  }, [dayFocus, state.equipment]);

  const plan = useMemo(() => {
    const cats = dayToCategories(dayFocus);
    const ranked = [...pool].sort((a, b) => {
      const aS = (a.levels.includes(state.level) ? 2 : 0) + (a.goals.includes(state.goal) ? 2 : 0) + (shuffleSeed ? ((a.id.charCodeAt(0) + shuffleSeed) % 5) : 0);
      const bS = (b.levels.includes(state.level) ? 2 : 0) + (b.goals.includes(state.goal) ? 2 : 0) + (shuffleSeed ? ((b.id.charCodeAt(0) + shuffleSeed) % 5) : 0);
      return bS - aS;
    });
    const picked = [];
    const seen = new Set();
    for (const c of cats) {
      const match = ranked.find((e) => e.category === c && !seen.has(e.id));
      if (match) { picked.push(match); seen.add(match.id); }
    }
    for (const e of ranked) {
      if (picked.length >= 6) break;
      if (!seen.has(e.id)) { picked.push(e); seen.add(e.id); }
    }
    return picked.map((ex, i) => swaps[i] || ex);
  }, [pool, dayFocus, state.level, state.goal, shuffleSeed, swaps]);

  // HIIT interval tick
  useEffect(() => {
    if (!hiitRunning) return undefined;
    const id = setInterval(() => {
      setHiitLeft((prev) => {
        if (prev <= 1) {
          Vibration.vibrate([0, 160, 80, 160]);
          const w = Math.max(5, parseInt(workSec, 10) || 40);
          const r = Math.max(5, parseInt(restSec, 10) || 20);
          const totalR = Math.max(1, parseInt(rounds, 10) || 8);
          if (hiitPhase === 'work') {
            if (hiitRound >= totalR) {
              setHiitRunning(false);
              onCompleteWorkout(2);
              return 0;
            }
            setHiitPhase('rest');
            return r;
          }
          setHiitRound((n) => n + 1);
          setHiitPhase('work');
          return w;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [hiitRunning, hiitPhase, hiitRound, workSec, restSec, rounds]);

  const toggleEquipment = (id) => {
    if (id === 'bodyweight') return;
    const exists = state.equipment.includes(id);
    const next = exists ? state.equipment.filter((x) => x !== id) : [...state.equipment, id];
    setSwaps({});
    onUpdate({ equipment: next });
  };

  const swapExercise = (idx) => {
    const used = new Set(plan.map((p) => p.id));
    const alt = pool.find((e) => e.category === plan[idx].category && !used.has(e.id)) || pool.find((e) => !used.has(e.id));
    if (!alt) return;
    setSwaps((s) => ({ ...s, [idx]: alt }));
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
      {/* Filters */}
      <View style={styles.card}>
        <Text style={styles.eyebrow}>ROUTINE / SPLIT</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {ROUTINES.map((r) => (
            <TouchableOpacity
              key={r.id}
              style={[styles.chip, state.routineId === r.id && styles.chipActive]}
              onPress={() => { setSwaps({}); onUpdate({ routineId: r.id, dayFocus: r.days[0] }); }}
            >
              <Text style={[styles.chipText, state.routineId === r.id && styles.chipTextActive]}>{r.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={[styles.eyebrow, { marginTop: 8 }]}>DAY FOCUS</Text>
        <View style={styles.wrapRow}>
          {activeRoutine.days.map((d) => (
            <TouchableOpacity
              key={d}
              style={[styles.chip, dayFocus === d && styles.chipActive]}
              onPress={() => { setSwaps({}); onUpdate({ dayFocus: d }); }}
            >
              <Text style={[styles.chipText, dayFocus === d && styles.chipTextActive]}>{d}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.eyebrow, { marginTop: 12 }]}>GOAL &amp; LEVEL</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {GOALS.map((g) => (
            <TouchableOpacity key={g} style={[styles.chip, state.goal === g && styles.chipActive]} onPress={() => onUpdate({ goal: g })}>
              <Text style={[styles.chipText, state.goal === g && styles.chipTextActive]}>{g}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={styles.wrapRow}>
          {LEVELS.map((l) => (
            <TouchableOpacity key={l} style={[styles.chip, state.level === l && styles.chipActive]} onPress={() => onUpdate({ level: l })}>
              <Text style={[styles.chipText, state.level === l && styles.chipTextActive]}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.eyebrow, { marginTop: 12 }]}>EQUIPMENT YOU HAVE</Text>
        <View style={styles.wrapRow}>
          {EQUIPMENT_OPTIONS.map((eq) => {
            const on = state.equipment.includes(eq.id);
            return (
              <TouchableOpacity key={eq.id} style={[styles.chip, on && styles.chipActive]} onPress={() => toggleEquipment(eq.id)}>
                <Text style={[styles.chipText, on && styles.chipTextActive]}>{eq.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Action Header */}
      <View style={styles.rowBetween}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{activeRoutine.name} — {dayFocus}</Text>
          <Text style={styles.sub}>{plan.length} exercises matched to your gear</Text>
        </View>
      </View>
      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => { setSwaps({}); setShuffleSeed((s) => s + 1); }}>
          <Text style={styles.secondaryBtnText}>Shuffle Variations</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => onCompleteWorkout(2)}>
          <Text style={styles.primaryBtnText}>Complete (+Streak)</Text>
        </TouchableOpacity>
      </View>

      {/* Exercise Cards */}
      {plan.map((ex, idx) => (
        <View key={`${ex.id}-${idx}`} style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.exName}>{ex.name}</Text>
              <Text style={styles.sub}>{ex.muscles.join(' • ')}</Text>
            </View>
            <Text style={styles.rx}>{prescription(state.goal, state.level)}</Text>
          </View>
          <Text style={styles.cue}>{ex.cue}</Text>
          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.ghostBtn} onPress={() => swapExercise(idx)}>
              <Text style={styles.ghostBtnText}>Swap</Text>
            </TouchableOpacity>
            {ex.fatigueName && (
              <TouchableOpacity style={styles.ghostBtn} onPress={() => onOpenCounter(ex.fatigueName)}>
                <Text style={[styles.ghostBtnText, { color: '#B6FF2E' }]}>Track in Counter →</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      ))}

      {/* HIIT Interval Timer */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.eyebrow}>CARDIO &amp; FAT LOSS</Text>
            <Text style={styles.title}>HIIT Interval Timer</Text>
            <Text style={styles.sub}>
              {hiitRound === 0 ? 'Ready' : hiitPhase === 'work' ? 'WORK — Push pace!' : 'REST — Recover'} • Round {hiitRound}/{rounds}
            </Text>
          </View>
          <Text style={[styles.timer, { color: hiitPhase === 'work' ? '#B6FF2E' : '#2DD4BF' }]}>
            {formatTime(hiitLeft)}
          </Text>
        </View>

        <View style={styles.inputRow}>
          <View style={styles.inputCol}>
            <Text style={styles.miniLbl}>Work (s)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={workSec} onChangeText={setWorkSec} />
          </View>
          <View style={styles.inputCol}>
            <Text style={styles.miniLbl}>Rest (s)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={restSec} onChangeText={setRestSec} />
          </View>
          <View style={styles.inputCol}>
            <Text style={styles.miniLbl}>Rounds</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={rounds} onChangeText={setRounds} />
          </View>
        </View>

        <View style={styles.btnRow}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => {
              if (hiitRunning) { setHiitRunning(false); return; }
              if (hiitRound === 0) {
                setHiitRound(1);
                setHiitPhase('work');
                setHiitLeft(Math.max(5, parseInt(workSec, 10) || 40));
              }
              setHiitRunning(true);
            }}
          >
            <Text style={styles.primaryBtnText}>{hiitRunning ? 'Pause' : 'Start HIIT'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => {
              setHiitRunning(false);
              setHiitRound(0);
              setHiitPhase('work');
              setHiitLeft(Math.max(5, parseInt(workSec, 10) || 40));
            }}
          >
            <Text style={styles.secondaryBtnText}>Reset</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12, paddingBottom: 40 },
  card: { backgroundColor: '#151A23', borderColor: '#232A37', borderWidth: 1, borderRadius: 16, padding: 15, gap: 8 },
  eyebrow: { color: '#667085', fontSize: 10, fontWeight: '700', letterSpacing: 1.2 },
  title: { color: '#F3F6FA', fontSize: 17, fontWeight: '800' },
  sub: { color: '#98A2B3', fontSize: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  chipRow: { gap: 7, paddingVertical: 6 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, paddingTop: 4 },
  chip: { backgroundColor: '#0E1218', borderColor: '#232A37', borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipActive: { backgroundColor: 'rgba(182, 255, 46, 0.14)', borderColor: 'rgba(182, 255, 46, 0.45)' },
  chipText: { color: '#98A2B3', fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  chipTextActive: { color: '#B6FF2E' },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  primaryBtn: { flex: 1, backgroundColor: '#B6FF2E', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  primaryBtnText: { color: '#0B0E13', fontWeight: '800', fontSize: 13 },
  secondaryBtn: { flex: 1, backgroundColor: '#151A23', borderColor: '#323C4E', borderWidth: 1, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  secondaryBtnText: { color: '#F3F6FA', fontWeight: '700', fontSize: 13 },
  ghostBtn: { backgroundColor: '#0E1218', borderColor: '#232A37', borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  ghostBtnText: { color: '#98A2B3', fontSize: 12, fontWeight: '700' },
  exName: { color: '#F3F6FA', fontSize: 15, fontWeight: '800' },
  rx: { color: '#B6FF2E', backgroundColor: 'rgba(182,255,46,0.12)', fontWeight: '800', fontSize: 12, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  cue: { color: '#98A2B3', fontSize: 12, lineHeight: 18 },
  timer: { fontSize: 30, fontWeight: '900', fontVariant: ['tabular-nums'] },
  inputRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  inputCol: { flex: 1, gap: 4 },
  miniLbl: { color: '#667085', fontSize: 11, fontWeight: '600' },
  input: { backgroundColor: '#0E1218', borderColor: '#232A37', borderWidth: 1, borderRadius: 10, color: '#F3F6FA', paddingHorizontal: 10, paddingVertical: 8, fontSize: 14 },
});
