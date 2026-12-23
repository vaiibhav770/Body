import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';

import OverviewScreen, { computeStreaks } from './src/screens/OverviewScreen';
import PhysiqueScreen from './src/screens/PhysiqueScreen';
import RoutineScreen from './src/screens/RoutineScreen';
import BodyMapScreen from './src/screens/BodyMapScreen';
import SkillsScreen from './src/screens/SkillsScreen';
import CounterScreen from './src/screens/CounterScreen';

const STORAGE_STATE_KEY = 'ascend_expo_state_v1';
const STORAGE_CHECKINS_KEY = 'ascend_expo_checkins_v1';

const TABS = [
  { id: 'overview', label: 'Home' },
  { id: 'physique', label: 'Physique' },
  { id: 'routine', label: 'Routine' },
  { id: 'bodymap', label: 'Muscles' },
  { id: 'skills', label: 'Skills' },
  { id: 'counter', label: 'Counter' },
];

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const DEFAULT_STATE = {
  activity: {},
  routineId: 'ppl',
  dayFocus: 'Push',
  goal: 'hypertrophy',
  level: 'intermediate',
  equipment: ['bodyweight', 'pullup_bar', 'dip_bars', 'dumbbells'],
  skillProgress: {},
  fatigueSets: {},
  keepPhotosOnSave: true,
  bodyProfile: {
    sex: 'male',
    age: '',
    height: '',
    weight: '',
    waist: '',
    neck: '',
    hip: '',
    activity: 1.55,
  },
};

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [state, setState] = useState(DEFAULT_STATE);
  const [checkins, setCheckins] = useState([]);
  const [hydrated, setHydrated] = useState(false);

  // Load saved workout state & check-ins from device storage on startup
  useEffect(() => {
    (async () => {
      try {
        const rawState = await AsyncStorage.getItem(STORAGE_STATE_KEY);
        const rawCheckins = await AsyncStorage.getItem(STORAGE_CHECKINS_KEY);
        if (rawState) {
          setState({ ...DEFAULT_STATE, ...JSON.parse(rawState) });
        }
        if (rawCheckins) {
          setCheckins(JSON.parse(rawCheckins));
        }
      } catch {
        // Use defaults if storage read fails
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  // Save state whenever it changes (after initial load)
  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, hydrated]);

  // Save check-ins whenever they change
  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_CHECKINS_KEY, JSON.stringify(checkins)).catch(() => {});
  }, [checkins, hydrated]);

  const updateState = (patch) => setState((prev) => ({ ...prev, ...patch }));

  const logActivity = (weight = 1) => {
    const key = todayKey();
    setState((prev) => ({
      ...prev,
      activity: { ...prev.activity, [key]: (prev.activity[key] || 0) + weight },
    }));
  };

  const handleLogSet = (newSet) => {
    const key = todayKey();
    setState((prev) => ({
      ...prev,
      activity: { ...prev.activity, [key]: (prev.activity[key] || 0) + 1 },
      fatigueSets: {
        ...prev.fatigueSets,
        [key]: [...(prev.fatigueSets[key] || []), newSet],
      },
    }));
  };

  const handleClearTodaySets = () => {
    const key = todayKey();
    setState((prev) => ({
      ...prev,
      fatigueSets: { ...prev.fatigueSets, [key]: [] },
    }));
  };

  const handleUpdateSkill = (skillId, count) => {
    setState((prev) => ({
      ...prev,
      skillProgress: { ...prev.skillProgress, [skillId]: count },
    }));
  };

  const handleSaveCheckin = (entry) => {
    setCheckins((prev) => [...prev, entry]);
    logActivity(1);
  };

  const handleDeletePhotoOnly = (id) => {
    setCheckins((prev) =>
      prev.map((c) => (c.id === id ? { ...c, imageUri: null } : c))
    );
  };

  const handleDeleteCheckin = (id) => {
    setCheckins((prev) => prev.filter((c) => c.id !== id));
  };

  const { current: streak } = computeStreaks(state.activity);
  const todaySets = state.fatigueSets[todayKey()] || [];

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />

      {/* Top Header */}
      <View style={styles.header}>
        <Text style={styles.brand}>▲ Ascend</Text>
        <View style={styles.streakPill}>
          <Text style={styles.streakText}>🔥 {streak} day streak</Text>
        </View>
      </View>

      {/* Active Screen */}
      <View style={styles.body}>
        {activeTab === 'overview' && (
          <OverviewScreen
            state={state}
            savedCheckinsCount={checkins.length}
            onLogToday={() => logActivity(1)}
            onJump={setActiveTab}
          />
        )}

        {activeTab === 'physique' && (
          <PhysiqueScreen
            state={state}
            checkins={checkins}
            onUpdateState={updateState}
            onSaveCheckin={handleSaveCheckin}
            onDeletePhotoOnly={handleDeletePhotoOnly}
            onDeleteCheckin={handleDeleteCheckin}
            onDeleteAllCheckins={() => setCheckins([])}
            onOpenCardio={() => {
              updateState({ routineId: 'cardio', dayFocus: 'Fat Loss HIIT' });
              setActiveTab('routine');
            }}
          />
        )}

        {activeTab === 'routine' && (
          <RoutineScreen
            state={state}
            onUpdate={updateState}
            onCompleteWorkout={(w) => logActivity(w)}
            onOpenCounter={() => setActiveTab('counter')}
          />
        )}

        {activeTab === 'bodymap' && (
          <BodyMapScreen
            equipment={state.equipment}
            onOpenCounter={() => setActiveTab('counter')}
            onLogActivity={(w) => logActivity(w)}
          />
        )}

        {activeTab === 'skills' && (
          <SkillsScreen
            skillProgress={state.skillProgress}
            onUpdateProgress={handleUpdateSkill}
            onLogPractice={(w) => logActivity(w)}
          />
        )}

        {activeTab === 'counter' && (
          <CounterScreen
            todaySets={todaySets}
            onLogSet={handleLogSet}
            onClearToday={handleClearTodaySets}
          />
        )}
      </View>

      {/* Bottom Tab Navigation */}
      <View style={styles.bottomBar}>
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              style={styles.bTab}
              onPress={() => setActiveTab(t.id)}
            >
              <View style={[styles.dot, active && styles.dotActive]} />
              <Text style={[styles.bTabText, active && styles.bTabTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#090B0F',
    paddingTop: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomColor: '#232A37',
    borderBottomWidth: 1,
  },
  brand: {
    color: '#F3F6FA',
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  streakPill: {
    backgroundColor: '#151A23',
    borderColor: '#232A37',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  streakText: {
    color: '#F3F6FA',
    fontSize: 12,
    fontWeight: '700',
  },
  body: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: '#11151C',
    borderTopColor: '#232A37',
    borderTopWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  bTab: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 99,
    backgroundColor: 'transparent',
  },
  dotActive: {
    backgroundColor: '#B6FF2E',
  },
  bTabText: {
    color: '#667085',
    fontSize: 10,
    fontWeight: '700',
  },
  bTabTextActive: {
    color: '#B6FF2E',
  },
});
