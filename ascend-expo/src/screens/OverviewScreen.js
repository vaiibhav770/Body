import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ROUTINES, SKILLS } from '../data/ascendData';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dateKey(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeStreaks(activity = {}) {
  const keys = Object.keys(activity).filter((k) => activity[k] > 0).sort();
  let current = 0;
  let offset = activity[dateKey(0)] > 0 ? 0 : -1;
  while (activity[dateKey(offset)] > 0) {
    current++;
    offset--;
  }
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const k of keys) {
    const [y, m, d] = k.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (prev) {
      const diff = Math.round((dt - prev) / 86400000);
      run = diff === 1 ? run + 1 : 1;
    } else {
      run = 1;
    }
    if (run > longest) longest = run;
    prev = dt;
  }
  return { current, longest, totalDays: keys.length };
}

export default function OverviewScreen({ state, savedCheckinsCount, onLogToday, onJump }) {
  const { current, longest, totalDays } = computeStreaks(state.activity);
  const todayLogged = (state.activity[dateKey(0)] || 0) > 0;
  const todaySets = state.fatigueSets[dateKey(0)] || [];
  const todayReps = todaySets.reduce((sum, s) => sum + s.reps, 0);
  const startedSkills = SKILLS.filter((sk) => (state.skillProgress[sk.id] || 0) > 0).length;
  const routineName = ROUTINES.find((r) => r.id === state.routineId)?.name || 'Push / Pull / Legs';

  // 28-day heatmap count
  let active28 = 0;
  const heatCells = [];
  for (let i = -27; i <= 0; i++) {
    const score = state.activity[dateKey(i)] || 0;
    if (score > 0) active28++;
    heatCells.push({ key: dateKey(i), score });
  }

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
      {/* Streak Hero */}
      <View style={[styles.card, styles.heroCard]}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>CONSISTENCY ENGINE</Text>
            <Text style={styles.heroNum}>{current}-Day Streak</Text>
            <Text style={styles.sub}>
              {todayLogged
                ? 'Today is checked in! Keep the momentum going.'
                : 'Log a workout, skill, or fatigue set to keep your streak alive.'}
            </Text>
          </View>
          <TouchableOpacity style={styles.primaryBtn} onPress={onLogToday}>
            <Text style={styles.primaryBtnText}>Log Today</Text>
          </TouchableOpacity>
        </View>

        {/* 7-Day Strip */}
        <View style={styles.weekStrip}>
          {[-6, -5, -4, -3, -2, -1, 0].map((offset) => {
            const d = new Date();
            d.setDate(d.getDate() + offset);
            const done = (state.activity[dateKey(offset)] || 0) > 0;
            const isToday = offset === 0;
            return (
              <View
                key={offset}
                style={[styles.weekDay, done && styles.weekDayDone, isToday && styles.weekDayToday]}
              >
                <Text style={styles.weekDayLbl}>{DAY_LABELS[d.getDay()]}</Text>
                <View style={[styles.weekDot, done && styles.weekDotDone]}>
                  <Text style={styles.weekDotText}>{done ? '✓' : ''}</Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.metricsRow}>
          <View>
            <Text style={styles.miniLbl}>Longest</Text>
            <Text style={styles.miniVal}>{longest} days</Text>
          </View>
          <View>
            <Text style={styles.miniLbl}>Active Days</Text>
            <Text style={styles.miniVal}>{totalDays}</Text>
          </View>
          <View>
            <Text style={styles.miniLbl}>Today</Text>
            <Text style={[styles.miniVal, todayLogged && { color: '#B6FF2E' }]}>
              {todayLogged ? 'Logged ✓' : 'Pending'}
            </Text>
          </View>
        </View>
      </View>

      {/* 28-Day Heatmap */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.eyebrow}>LAST 28 DAYS</Text>
            <Text style={styles.heading}>Activity Heatmap</Text>
          </View>
          <Text style={styles.badge}>{active28} / 28 days</Text>
        </View>
        <View style={styles.heatGrid}>
          {heatCells.map((c) => (
            <View
              key={c.key}
              style={[
                styles.heatCell,
                c.score >= 1 && styles.heat1,
                c.score >= 2 && styles.heat2,
                c.score >= 4 && styles.heat3,
              ]}
            />
          ))}
        </View>
      </View>

      {/* KPI Grid */}
      <View style={styles.kpiGrid}>
        <TouchableOpacity style={styles.kpiCard} onPress={() => onJump('counter')}>
          <Text style={styles.miniLbl}>Fatigue Reps Today</Text>
          <Text style={[styles.kpiVal, { color: '#B6FF2E' }]}>{todayReps}</Text>
          <Text style={styles.kpiSub}>{todaySets.length} set(s)</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.kpiCard} onPress={() => onJump('skills')}>
          <Text style={styles.miniLbl}>Calisthenics</Text>
          <Text style={styles.kpiVal}>{startedSkills}/{SKILLS.length}</Text>
          <Text style={styles.kpiSub}>skills started</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.kpiCard} onPress={() => onJump('routine')}>
          <Text style={styles.miniLbl}>Active Routine</Text>
          <Text style={styles.kpiValSm}>{routineName}</Text>
          <Text style={styles.kpiSub}>{state.equipment.length} gear items</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.kpiCard} onPress={() => onJump('physique')}>
          <Text style={styles.miniLbl}>Physique Lab</Text>
          <Text style={styles.kpiValSm}>{savedCheckinsCount} saved</Text>
          <Text style={styles.kpiSub}>100% on-device</Text>
        </TouchableOpacity>
      </View>

      {/* Quick Launchers */}
      <View style={styles.launchers}>
        {[
          { id: 'physique', title: 'Physique Lab & Cardio Advisor', sub: 'Photos, Day 1→N timeline, BMI, Navy BF% & TDEE' },
          { id: 'bodymap', title: 'Interactive Muscle Body Map', sub: 'Tap Front / Back muscles for matched exercises' },
          { id: 'routine', title: 'Smart Routine & HIIT Timer', sub: 'Strength & Cardio splits matched to your gear' },
          { id: 'counter', title: 'Fatigue Rep Counter', sub: 'Push-ups, pull-ups & dips with RPE & rest timer' },
        ].map((item) => (
          <TouchableOpacity key={item.id} style={styles.launcher} onPress={() => onJump(item.id)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.launcherTitle}>{item.title}</Text>
              <Text style={styles.launcherSub}>{item.sub}</Text>
            </View>
            <Text style={styles.arrow}>→</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, paddingBottom: 40 },
  card: { backgroundColor: '#151A23', borderColor: '#232A37', borderWidth: 1, borderRadius: 16, padding: 16 },
  heroCard: { borderColor: '#2B3647' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  eyebrow: { color: '#667085', fontSize: 10, fontWeight: '700', letterSpacing: 1.2, marginBottom: 4 },
  heroNum: { color: '#B6FF2E', fontSize: 28, fontWeight: '900' },
  heading: { color: '#F3F6FA', fontSize: 16, fontWeight: '800' },
  sub: { color: '#98A2B3', fontSize: 12, marginTop: 4, lineHeight: 17 },
  primaryBtn: { backgroundColor: '#B6FF2E', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  primaryBtnText: { color: '#0B0E13', fontWeight: '800', fontSize: 13 },
  weekStrip: { flexDirection: 'row', gap: 6, marginVertical: 16 },
  weekDay: { flex: 1, backgroundColor: '#0E1218', borderColor: '#232A37', borderWidth: 1, borderRadius: 10, paddingVertical: 8, alignItems: 'center', gap: 6 },
  weekDayDone: { backgroundColor: 'rgba(182, 255, 46, 0.1)', borderColor: 'rgba(182, 255, 46, 0.4)' },
  weekDayToday: { borderColor: '#2DD4BF' },
  weekDayLbl: { color: '#98A2B3', fontSize: 10, fontWeight: '600' },
  weekDot: { width: 20, height: 20, borderRadius: 99, borderWidth: 1.2, borderColor: '#323C4E', alignItems: 'center', justifyContent: 'center' },
  weekDotDone: { backgroundColor: '#B6FF2E', borderWidth: 0 },
  weekDotText: { color: '#0B0E13', fontSize: 11, fontWeight: '900' },
  metricsRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopColor: '#232A37', borderTopWidth: 1, paddingTop: 12 },
  miniLbl: { color: '#667085', fontSize: 11 },
  miniVal: { color: '#F3F6FA', fontSize: 14, fontWeight: '800', marginTop: 2 },
  badge: { backgroundColor: '#0E1218', color: '#98A2B3', fontSize: 11, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' },
  heatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  heatCell: { width: '12.5%', aspectRatio: 1, borderRadius: 6, backgroundColor: '#0E1218', borderColor: '#232A37', borderWidth: 1 },
  heat1: { backgroundColor: 'rgba(182, 255, 46, 0.25)', borderColor: 'rgba(182, 255, 46, 0.35)' },
  heat2: { backgroundColor: 'rgba(182, 255, 46, 0.55)', borderColor: 'rgba(182, 255, 46, 0.65)' },
  heat3: { backgroundColor: '#B6FF2E', borderColor: '#B6FF2E' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48.4%', backgroundColor: '#151A23', borderColor: '#232A37', borderWidth: 1, borderRadius: 14, padding: 14 },
  kpiVal: { color: '#F3F6FA', fontSize: 24, fontWeight: '900', marginVertical: 4 },
  kpiValSm: { color: '#F3F6FA', fontSize: 15, fontWeight: '800', marginVertical: 6 },
  kpiSub: { color: '#667085', fontSize: 11 },
  launchers: { gap: 10 },
  launcher: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#151A23', borderColor: '#232A37', borderWidth: 1, borderRadius: 14, padding: 14 },
  launcherTitle: { color: '#F3F6FA', fontSize: 14, fontWeight: '800' },
  launcherSub: { color: '#98A2B3', fontSize: 12, marginTop: 2 },
  arrow: { color: '#667085', fontSize: 18, marginLeft: 10 },
});
