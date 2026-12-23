import React, { useEffect, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';

const DEFAULT_EXERCISES = [
  'Push-Ups',
  'Pull-Ups',
  'Chin-Ups',
  'Dips',
  'Diamond Push-Ups',
  'Bodyweight Squats',
  'Hanging Leg Raises',
  'Inverted Rows',
  'Burpees',
];

const RPE_OPTIONS = [
  { value: 4, label: 'Easy', desc: '4 — Easy (plenty left)' },
  { value: 6, label: 'Mod', desc: '6 — Moderate (4 reps left)' },
  { value: 8, label: 'Hard', desc: '8 — Hard (2 reps left)' },
  { value: 9, label: 'Near', desc: '9 — Near Failure (1 left)' },
  { value: 10, label: 'Fail', desc: '10 — True Failure!' },
];

const TIMER_PRESETS = [30, 60, 90, 120, 180];

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export default function CounterScreen({ todaySets, onLogSet, onClearToday }) {
  // Exercise list & selected exercise
  const [exercises, setExercises] = useState(DEFAULT_EXERCISES);
  const [activeEx, setActiveEx] = useState('Push-Ups');

  // Counter & RPE state
  const [reps, setReps] = useState(0);
  const [history, setHistory] = useState([]);
  const [rpe, setRpe] = useState(8);

  // Rest timer state
  const [timerPreset, setTimerPreset] = useState(90);
  const [timeLeft, setTimeLeft] = useState(90);
  const [timerRunning, setTimerRunning] = useState(false);

  // Custom exercise modal
  const [modalOpen, setModalOpen] = useState(false);
  const [customName, setCustomName] = useState('');

  // Tick rest timer every 1 second while running
  useEffect(() => {
    if (!timerRunning) return undefined;
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          Vibration.vibrate([0, 180, 100, 180]);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const adjustReps = (delta) => {
    Vibration.vibrate(12);
    setHistory((h) => [...h.slice(-29), reps]);
    setReps((r) => Math.max(0, r + delta));
  };

  const undoRep = () => {
    if (history.length === 0) return;
    setReps(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
  };

  const handleLogSet = () => {
    if (reps <= 0) return;
    Vibration.vibrate(35);
    const now = new Date();
    onLogSet({
      id: String(Date.now()),
      exercise: activeEx,
      reps,
      rpe,
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    setReps(0);
    setHistory([]);
    // Auto-start rest timer
    setTimeLeft(timerPreset);
    setTimerRunning(true);
  };

  const addCustomExercise = () => {
    const clean = customName.trim();
    if (!clean) return;
    if (!exercises.includes(clean)) {
      setExercises((list) => [...list, clean]);
    }
    setActiveEx(clean);
    setReps(0);
    setHistory([]);
    setCustomName('');
    setModalOpen(false);
  };

  // Sets for currently selected exercise
  const exSets = todaySets.filter((s) => s.exercise === activeEx);
  const totalReps = exSets.reduce((sum, s) => sum + s.reps, 0);
  const bestSet = exSets.length ? Math.max(...exSets.map((s) => s.reps)) : 0;
  const maxBar = Math.max(...exSets.map((s) => s.reps), 1);

  let dropLabel = '0% drop-off';
  if (exSets.length >= 2 && exSets[0].reps > 0) {
    const drop = Math.round(
      ((exSets[0].reps - exSets[exSets.length - 1].reps) / exSets[0].reps) * 100
    );
    dropLabel = drop > 0 ? `-${drop}% fatigue drop` : `+${Math.abs(drop)}% build`;
  } else if (exSets.length === 1) {
    dropLabel = 'Baseline set';
  }

  const rpeMeta = RPE_OPTIONS.find((o) => o.value === rpe) || RPE_OPTIONS[2];
  const timerPct = timerPreset > 0 ? (timeLeft / timerPreset) * 100 : 0;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {/* Exercise Selector Card */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.eyebrow}>FATIGUE COUNTER</Text>
            <Text style={styles.title}>{activeEx}</Text>
          </View>
          <TouchableOpacity
            style={styles.ghostBtn}
            onPress={() => setModalOpen(true)}
          >
            <Text style={styles.ghostBtnText}>+ Custom</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {exercises.map((name) => {
            const active = name === activeEx;
            return (
              <TouchableOpacity
                key={name}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => {
                  setActiveEx(name);
                  setReps(0);
                  setHistory([]);
                }}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Big Live Rep Counter */}
        <View style={styles.stage}>
          <Text style={styles.counterNum}>{reps}</Text>
          <Text style={styles.counterSub}>
            Set {exSets.length + 1} • Push close to clean failure
          </Text>

          <View style={styles.tapRow}>
            <TouchableOpacity
              style={styles.tapBtn}
              onPress={() => adjustReps(-1)}
            >
              <Text style={styles.tapBtnText}>-1</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tapBtn, styles.tapBtnMain]}
              onPress={() => adjustReps(1)}
            >
              <Text style={styles.tapBtnMainText}>+1</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.tapBtn}
              onPress={() => adjustReps(5)}
            >
              <Text style={styles.tapBtnText}>+5</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.tapBtn}
              onPress={() => adjustReps(10)}
            >
              <Text style={styles.tapBtnText}>+10</Text>
            </TouchableOpacity>
          </View>

          {/* RPE Fatigue Gauge */}
          <View style={styles.rpeWrap}>
            <View style={styles.rowBetween}>
              <Text style={styles.smallMuted}>Fatigue (RPE)</Text>
              <Text style={styles.rpeValue}>{rpeMeta.desc}</Text>
            </View>
            <View style={styles.rpeRow}>
              {RPE_OPTIONS.map((opt) => {
                const active = opt.value === rpe;
                const isFail = opt.value === 10;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.rpeBtn,
                      active && (isFail ? styles.rpeBtnFail : styles.rpeBtnActive),
                    ]}
                    onPress={() => setRpe(opt.value)}
                  >
                    <Text
                      style={[
                        styles.rpeBtnText,
                        active &&
                          (isFail
                            ? styles.rpeBtnFailText
                            : styles.rpeBtnActiveText),
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.meterTrack}>
              <View
                style={[
                  styles.meterFill,
                  {
                    width: `${rpe * 10}%`,
                    backgroundColor: rpe >= 10 ? '#FB7185' : rpe >= 8 ? '#FBBF24' : '#B6FF2E',
                  },
                ]}
              />
            </View>
          </View>

          {/* Actions */}
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={undoRep}>
              <Text style={styles.secondaryBtnText}>Undo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => {
                setReps(0);
                setHistory([]);
              }}
            >
              <Text style={styles.secondaryBtnText}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.primaryBtn, reps <= 0 && styles.btnDisabled]}
              disabled={reps <= 0}
              onPress={handleLogSet}
            >
              <Text style={styles.primaryBtnText}>Log Set &amp; Rest</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Rest Timer Card */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.eyebrow}>RECOVERY</Text>
            <Text style={styles.cardHeading}>Rest Timer</Text>
          </View>
          <Text style={styles.timerDisplay}>{formatTime(timeLeft)}</Text>
        </View>

        <View style={styles.presetRow}>
          {TIMER_PRESETS.map((sec) => {
            const active = sec === timerPreset;
            return (
              <TouchableOpacity
                key={sec}
                style={[styles.presetBtn, active && styles.presetBtnActive]}
                onPress={() => {
                  setTimerRunning(false);
                  setTimerPreset(sec);
                  setTimeLeft(sec);
                }}
              >
                <Text
                  style={[
                    styles.presetText,
                    active && styles.presetTextActive,
                  ]}
                >
                  {sec}s
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.meterTrack}>
          <View
            style={[
              styles.meterFill,
              { width: `${timerPct}%`, backgroundColor: '#2DD4BF' },
            ]}
          />
        </View>

        <View style={styles.timerActions}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => {
              if (timeLeft === 0) setTimeLeft(timerPreset);
              setTimerRunning((r) => !r);
            }}
          >
            <Text style={styles.primaryBtnText}>
              {timerRunning ? 'Pause' : 'Start'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => {
              setTimerRunning(false);
              setTimeLeft(timerPreset);
            }}
          >
            <Text style={styles.secondaryBtnText}>Reset</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Fatigue Drop-Off Chart */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.eyebrow}>FATIGUE DROP-OFF</Text>
            <Text style={styles.cardHeading}>{activeEx} Today</Text>
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{dropLabel}</Text>
          </View>
        </View>

        {exSets.length === 0 ? (
          <Text style={styles.emptyText}>
            Log sets to visualize your fatigue curve across sets.
          </Text>
        ) : (
          <View style={styles.barChart}>
            {exSets.map((s, idx) => {
              const barHeight = Math.max(14, Math.round((s.reps / maxBar) * 84));
              return (
                <View key={s.id} style={styles.barCol}>
                  <Text style={styles.barVal}>{s.reps}</Text>
                  <View style={[styles.bar, { height: barHeight }]} />
                  <Text style={styles.barLbl}>S{idx + 1}</Text>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.statsRow}>
          <View>
            <Text style={styles.smallMuted}>Volume</Text>
            <Text style={styles.statVal}>{totalReps} reps</Text>
          </View>
          <View>
            <Text style={styles.smallMuted}>Best Set</Text>
            <Text style={styles.statVal}>{bestSet}</Text>
          </View>
          <View>
            <Text style={styles.smallMuted}>Sets Today</Text>
            <Text style={styles.statVal}>{exSets.length}</Text>
          </View>
        </View>
      </View>

      {/* Today's Full Log */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardHeading}>Today's Fatigue Log</Text>
          {todaySets.length > 0 && (
            <TouchableOpacity style={styles.ghostBtn} onPress={onClearToday}>
              <Text style={styles.ghostBtnText}>Clear Today</Text>
            </TouchableOpacity>
          )}
        </View>

        {todaySets.length === 0 ? (
          <Text style={styles.emptyText}>No sets logged yet today.</Text>
        ) : (
          <View style={styles.logList}>
            {[...todaySets].reverse().map((s) => (
              <View key={s.id} style={styles.logRow}>
                <View>
                  <Text style={styles.logEx}>{s.exercise}</Text>
                  <Text style={styles.smallMuted}>{s.time}</Text>
                </View>
                <View style={styles.logRight}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>RPE {s.rpe}</Text>
                  </View>
                  <Text style={styles.logReps}>{s.reps} reps</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Custom Exercise Modal */}
      <Modal
        visible={modalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.cardHeading}>Add Fatigue Exercise</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Archer Push-Ups"
              placeholderTextColor="#667085"
              value={customName}
              onChangeText={setCustomName}
              maxLength={32}
            />
            <View style={styles.timerActions}>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={addCustomExercise}
              >
                <Text style={styles.primaryBtnText}>Add Exercise</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => setModalOpen(false)}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#151A23',
    borderColor: '#232A37',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  eyebrow: {
    color: '#667085',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  title: {
    color: '#F3F6FA',
    fontSize: 20,
    fontWeight: '800',
  },
  cardHeading: {
    color: '#F3F6FA',
    fontSize: 16,
    fontWeight: '800',
  },
  chipRow: {
    gap: 8,
    paddingVertical: 12,
  },
  chip: {
    backgroundColor: '#0E1218',
    borderColor: '#232A37',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  chipActive: {
    backgroundColor: 'rgba(182, 255, 46, 0.14)',
    borderColor: 'rgba(182, 255, 46, 0.45)',
  },
  chipText: {
    color: '#98A2B3',
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#B6FF2E',
  },
  stage: {
    backgroundColor: '#0E1218',
    borderColor: '#232A37',
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
  },
  counterNum: {
    color: '#B6FF2E',
    fontSize: 72,
    fontWeight: '900',
    lineHeight: 80,
  },
  counterSub: {
    color: '#667085',
    fontSize: 12,
    marginBottom: 16,
  },
  tapRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    marginBottom: 16,
  },
  tapBtn: {
    flex: 1,
    backgroundColor: '#151A23',
    borderColor: '#323C4E',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  tapBtnMain: {
    flex: 1.5,
    backgroundColor: '#B6FF2E',
    borderColor: '#B6FF2E',
  },
  tapBtnText: {
    color: '#F3F6FA',
    fontSize: 17,
    fontWeight: '800',
  },
  tapBtnMainText: {
    color: '#0B0E13',
    fontSize: 20,
    fontWeight: '900',
  },
  rpeWrap: {
    width: '100%',
    marginBottom: 16,
    gap: 8,
  },
  smallMuted: {
    color: '#667085',
    fontSize: 12,
  },
  rpeValue: {
    color: '#F3F6FA',
    fontSize: 12,
    fontWeight: '700',
  },
  rpeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  rpeBtn: {
    flex: 1,
    backgroundColor: '#151A23',
    borderColor: '#232A37',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 7,
    alignItems: 'center',
  },
  rpeBtnActive: {
    backgroundColor: 'rgba(251, 191, 36, 0.16)',
    borderColor: 'rgba(251, 191, 36, 0.45)',
  },
  rpeBtnFail: {
    backgroundColor: 'rgba(251, 113, 133, 0.18)',
    borderColor: 'rgba(251, 113, 133, 0.5)',
  },
  rpeBtnText: {
    color: '#98A2B3',
    fontSize: 11,
    fontWeight: '700',
  },
  rpeBtnActiveText: {
    color: '#FBBF24',
  },
  rpeBtnFailText: {
    color: '#FB7185',
  },
  meterTrack: {
    width: '100%',
    height: 7,
    backgroundColor: '#151A23',
    borderRadius: 999,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: 999,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  primaryBtn: {
    flex: 1.5,
    backgroundColor: '#B6FF2E',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#0B0E13',
    fontWeight: '800',
    fontSize: 14,
  },
  btnDisabled: {
    opacity: 0.45,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#151A23',
    borderColor: '#323C4E',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: '#F3F6FA',
    fontWeight: '700',
    fontSize: 13,
  },
  ghostBtn: {
    backgroundColor: '#0E1218',
    borderColor: '#232A37',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  ghostBtnText: {
    color: '#98A2B3',
    fontSize: 12,
    fontWeight: '700',
  },
  timerDisplay: {
    color: '#2DD4BF',
    fontSize: 30,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
    marginVertical: 12,
  },
  presetBtn: {
    flex: 1,
    backgroundColor: '#0E1218',
    borderColor: '#232A37',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 7,
    alignItems: 'center',
  },
  presetBtnActive: {
    backgroundColor: 'rgba(45, 212, 191, 0.14)',
    borderColor: 'rgba(45, 212, 191, 0.45)',
  },
  presetText: {
    color: '#98A2B3',
    fontSize: 12,
    fontWeight: '700',
  },
  presetTextActive: {
    color: '#2DD4BF',
  },
  timerActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  badge: {
    backgroundColor: '#0E1218',
    borderColor: '#232A37',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  badgeText: {
    color: '#98A2B3',
    fontSize: 11,
    fontWeight: '700',
  },
  emptyText: {
    color: '#667085',
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 16,
  },
  barChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    minHeight: 116,
    paddingTop: 14,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  bar: {
    width: '80%',
    maxWidth: 36,
    backgroundColor: '#B6FF2E',
    borderRadius: 6,
  },
  barVal: {
    color: '#F3F6FA',
    fontSize: 12,
    fontWeight: '700',
  },
  barLbl: {
    color: '#667085',
    fontSize: 11,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopColor: '#232A37',
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 12,
  },
  statVal: {
    color: '#F3F6FA',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  logList: {
    gap: 8,
    marginTop: 10,
  },
  logRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0E1218',
    borderColor: '#232A37',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  logEx: {
    color: '#F3F6FA',
    fontSize: 13,
    fontWeight: '700',
  },
  logRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logReps: {
    color: '#B6FF2E',
    fontSize: 13,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#151A23',
    borderColor: '#323C4E',
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  input: {
    backgroundColor: '#0E1218',
    borderColor: '#232A37',
    borderWidth: 1,
    borderRadius: 10,
    color: '#F3F6FA',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
});
