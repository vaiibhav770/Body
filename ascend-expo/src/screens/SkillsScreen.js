import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SKILLS } from '../data/ascendData';

const FILTERS = ['All', 'Push', 'Pull', 'Core', 'Legs'];

export default function SkillsScreen({ skillProgress, onUpdateProgress, onLogPractice }) {
  const [filter, setFilter] = useState('All');
  const [activeSkill, setActiveSkill] = useState(null);

  const visible = SKILLS.filter((sk) => filter === 'All' || sk.category === filter);

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
      <Text style={styles.eyebrow}>CALISTHENICS ACADEMY</Text>
      <Text style={styles.title}>Skill Progressions</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.chip, filter === f && styles.chipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {visible.map((sk) => {
        const done = Math.min(skillProgress[sk.id] || 0, sk.steps.length);
        const pct = Math.round((done / sk.steps.length) * 100);
        const next = sk.steps[done] || sk.steps[sk.steps.length - 1];
        return (
          <TouchableOpacity key={sk.id} style={styles.card} onPress={() => setActiveSkill(sk)}>
            <View style={styles.rowBetween}>
              <Text style={styles.badgeAmber}>{sk.difficulty}</Text>
              <Text style={styles.badge}>{sk.category}</Text>
            </View>
            <Text style={styles.skillTitle}>{sk.name}</Text>
            <Text style={styles.sub}>{sk.summary}</Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${pct}%` }]} />
            </View>
            <View style={styles.rowBetween}>
              <Text style={styles.mini}>{done}/{sk.steps.length} mastered</Text>
              <Text style={styles.mini}>Next: {next.title}</Text>
            </View>
          </TouchableOpacity>
        );
      })}

      {/* Skill Detail Modal */}
      <Modal
        visible={Boolean(activeSkill)}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveSkill(null)}
      >
        {activeSkill && (
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.eyebrow}>
                    {activeSkill.category.toUpperCase()} • {activeSkill.equipment.toUpperCase()}
                  </Text>
                  <Text style={styles.title}>{activeSkill.name}</Text>
                </View>
                <TouchableOpacity style={styles.closeBtn} onPress={() => setActiveSkill(null)}>
                  <Text style={styles.closeText}>×</Text>
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 12 }}>
                <Text style={styles.sub}>{activeSkill.summary}</Text>

                {activeSkill.steps.map((st, idx) => {
                  const doneCount = skillProgress[activeSkill.id] || 0;
                  const isDone = idx < doneCount;
                  return (
                    <View key={st.title} style={[styles.stepCard, isDone && styles.stepDone]}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.stepTitle}>{idx + 1}. {st.title}</Text>
                        <Text style={styles.badge}>{st.target}</Text>
                      </View>
                      <Text style={styles.sub}>{st.detail}</Text>
                      <TouchableOpacity
                        style={styles.ghostBtn}
                        onPress={() => onUpdateProgress(activeSkill.id, isDone ? idx : idx + 1)}
                      >
                        <Text style={[styles.ghostBtnText, isDone && { color: '#B6FF2E' }]}>
                          {isDone ? 'Completed ✓ (Undo)' : 'Mark Step Mastered'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}

                <Text style={styles.sectionLbl}>Recommended Drills</Text>
                {activeSkill.drills.map((d) => (
                  <Text key={d} style={styles.sub}>• {d}</Text>
                ))}

                <Text style={styles.sectionLbl}>Common Mistakes</Text>
                {activeSkill.mistakes.map((m) => (
                  <Text key={m} style={styles.sub}>• {m}</Text>
                ))}

                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => { onLogPractice(1); setActiveSkill(null); }}
                >
                  <Text style={styles.primaryBtnText}>Log Skill Practice (+Streak)</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        )}
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12, paddingBottom: 40 },
  eyebrow: { color: '#667085', fontSize: 10, fontWeight: '700', letterSpacing: 1.2 },
  title: { color: '#F3F6FA', fontSize: 20, fontWeight: '800' },
  chipRow: { gap: 7, paddingVertical: 6 },
  chip: { backgroundColor: '#151A23', borderColor: '#232A37', borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  chipActive: { backgroundColor: 'rgba(182, 255, 46, 0.14)', borderColor: 'rgba(182, 255, 46, 0.45)' },
  chipText: { color: '#98A2B3', fontSize: 12, fontWeight: '700' },
  chipTextActive: { color: '#B6FF2E' },
  card: { backgroundColor: '#151A23', borderColor: '#232A37', borderWidth: 1, borderRadius: 16, padding: 15, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  badge: { backgroundColor: '#0E1218', color: '#98A2B3', fontSize: 10, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  badgeAmber: { backgroundColor: 'rgba(251, 191, 36, 0.14)', color: '#FBBF24', fontSize: 10, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  skillTitle: { color: '#F3F6FA', fontSize: 18, fontWeight: '800' },
  sub: { color: '#98A2B3', fontSize: 12, lineHeight: 18 },
  mini: { color: '#667085', fontSize: 11 },
  track: { height: 7, backgroundColor: '#0E1218', borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#B6FF2E', borderRadius: 999 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#151A23', borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, maxHeight: '86%', gap: 12 },
  closeBtn: { width: 34, height: 34, borderRadius: 9, backgroundColor: '#0E1218', alignItems: 'center', justifyContent: 'center' },
  closeText: { color: '#F3F6FA', fontSize: 22, lineHeight: 24 },
  stepCard: { backgroundColor: '#0E1218', borderColor: '#232A37', borderWidth: 1, borderRadius: 12, padding: 12, gap: 6 },
  stepDone: { borderColor: 'rgba(182, 255, 46, 0.45)', backgroundColor: 'rgba(182, 255, 46, 0.06)' },
  stepTitle: { color: '#F3F6FA', fontSize: 13, fontWeight: '700', flex: 1 },
  sectionLbl: { color: '#F3F6FA', fontSize: 14, fontWeight: '800', marginTop: 6 },
  ghostBtn: { alignSelf: 'flex-start', backgroundColor: '#151A23', borderColor: '#232A37', borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  ghostBtnText: { color: '#98A2B3', fontSize: 12, fontWeight: '700' },
  primaryBtn: { backgroundColor: '#B6FF2E', borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 8 },
  primaryBtnText: { color: '#0B0E13', fontWeight: '800', fontSize: 14 },
});
