import React, { useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

const POSES = ['Front', 'Side', 'Back'];
const CHECKLIST_ITEMS = [
  'Shoulders appear fuller / wider',
  'Waistline looks tighter / leaner',
  'Improved upper-chest / back detail',
  'Better posture & alignment',
  'Sharper arm / forearm separation',
  'Core / abs visibility improved',
];

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function daysBetween(a, b) {
  if (!a || !b) return 0;
  const da = new Date(a);
  const db = new Date(b);
  if (Number.isNaN(da.getTime()) || Number.isNaN(db.getTime())) return 0;
  return Math.round((db - da) / 86400000);
}

function computeBodyMetrics(profile = {}) {
  const h = parseFloat(profile.height);
  const w = parseFloat(profile.weight);
  const age = parseFloat(profile.age) || 24;
  const waist = parseFloat(profile.waist);
  const neck = parseFloat(profile.neck);
  const hip = parseFloat(profile.hip);
  const sex = profile.sex === 'female' ? 'female' : 'male';
  const act = parseFloat(profile.activity) || 1.55;
  if (!Number.isFinite(h) || !Number.isFinite(w) || h <= 0 || w <= 0) return null;

  const hm = h / 100;
  const bmi = w / (hm * hm);
  let bmiLabel = 'Healthy range';
  if (bmi < 18.5) bmiLabel = 'Underweight';
  else if (bmi >= 25 && bmi < 30) bmiLabel = 'Slightly elevated';
  else if (bmi >= 30) bmiLabel = 'High (fat-loss focus)';

  let bf;
  let bfSource;
  if (sex === 'male' && Number.isFinite(waist) && Number.isFinite(neck) && waist > neck) {
    bf = 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(h)) - 450;
    bfSource = 'US Navy formula';
  } else if (sex === 'female' && Number.isFinite(waist) && Number.isFinite(neck) && Number.isFinite(hip) && waist + hip > neck) {
    bf = 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.221 * Math.log10(h)) - 450;
    bfSource = 'US Navy formula';
  } else {
    bf = 1.2 * bmi + 0.23 * age - 10.8 * (sex === 'male' ? 1 : 0) - 5.4;
    bfSource = 'Rough BMI est.';
  }
  bf = Math.max(4, Math.min(55, bf));
  const fatKg = (w * bf) / 100;
  const leanKg = w - fatKg;
  const bmr = 10 * w + 6.25 * h - 5 * age + (sex === 'male' ? 5 : -161);
  const tdee = Math.round(bmr * act);
  return { bmi, bmiLabel, bf, bfSource, fatKg, leanKg, tdee, sex };
}

export default function PhysiqueScreen({
  state,
  checkins,
  onUpdateState,
  onSaveCheckin,
  onDeletePhotoOnly,
  onDeleteCheckin,
  onDeleteAllCheckins,
  onOpenCardio,
}) {
  const [pose, setPose] = useState('Front');
  const [timelineFilter, setTimelineFilter] = useState('All');
  const [slotA, setSlotA] = useState(null);
  const [slotB, setSlotB] = useState(null);

  const [date, setDate] = useState(todayKey());
  const [label, setLabel] = useState('');
  const [weight, setWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [notes, setNotes] = useState('');
  const [checked, setChecked] = useState([]);

  const numbered = useMemo(() => {
    const sorted = [...checkins].sort((a, b) => a.date.localeCompare(b.date));
    const base = sorted[0]?.date || todayKey();
    return sorted.map((c) => ({ ...c, dayNumber: Math.max(1, daysBetween(base, c.date) + 1) }));
  }, [checkins]);

  const filtered = numbered.filter((c) => timelineFilter === 'All' || c.pose === timelineFilter);

  const pickPhoto = async (slot) => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const uri = res.assets[0].uri;
    const obj = { uri, date: slot === 'B' ? date : null, dayNumber: null, weight: null, waist: null };
    if (slot === 'A') setSlotA(obj);
    else setSlotB(obj);
  };

  const toggleCheck = (item) => {
    setChecked((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSave = () => {
    const wtNum = weight.trim() ? parseFloat(weight) : null;
    const wsNum = waist.trim() ? parseFloat(waist) : null;
    if (!slotB && !label.trim() && wtNum === null && wsNum === null && !checked.length && !notes.trim()) {
      return;
    }
    const entry = {
      id: `chk_${Date.now()}`,
      date: date || todayKey(),
      pose,
      label: label.trim(),
      weight: Number.isFinite(wtNum) ? wtNum : null,
      waist: Number.isFinite(wsNum) ? wsNum : null,
      checklist: checked,
      notes: notes.trim(),
      imageUri: state.keepPhotosOnSave && slotB?.uri ? slotB.uri : null,
    };
    onSaveCheckin(entry);
    setLabel('');
    setNotes('');
    setChecked([]);
  };

  const bp = state.bodyProfile || {};
  const setBp = (patch) => onUpdateState({ bodyProfile: { ...bp, ...patch } });
  const metrics = computeBodyMetrics(bp);

  const highBf = metrics && (metrics.sex === 'male' ? metrics.bf >= 22 : metrics.bf >= 30);
  const modBf = metrics && (metrics.sex === 'male' ? metrics.bf >= 15 : metrics.bf >= 23);

  const elapsed = slotA?.date && slotB?.date ? Math.abs(daysBetween(slotA.date, slotB.date)) : null;

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
      {/* Privacy & Storage Control */}
      <View style={[styles.card, styles.privacyCard]}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={styles.privacyTitle}>100% On-Device Storage</Text>
            <Text style={styles.sub}>
              Zero cloud uploads. Toggle below to keep or skip saving photos.
            </Text>
          </View>
          <Switch
            value={Boolean(state.keepPhotosOnSave)}
            onValueChange={(val) => onUpdateState({ keepPhotosOnSave: val })}
            trackColor={{ false: '#232A37', true: 'rgba(182,255,46,0.5)' }}
            thumbColor={state.keepPhotosOnSave ? '#B6FF2E' : '#98A2B3'}
          />
        </View>
        <Text style={styles.badgeTeal}>
          {numbered.length} saved • {numbered.filter((c) => c.imageUri).length} photo(s) •{' '}
          {state.keepPhotosOnSave ? 'Keep photos ON' : 'Data-only mode'}
        </Text>
      </View>

      {/* Compare Stage */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.heading}>Baseline vs Current</Text>
          <View style={styles.seg}>
            {POSES.map((p) => (
              <TouchableOpacity
                key={p}
                style={[styles.segBtn, pose === p && styles.segActive]}
                onPress={() => setPose(p)}
              >
                <Text style={[styles.segText, pose === p && styles.segTextActive]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {elapsed !== null && (
          <View style={styles.spanStrip}>
            <Text style={styles.spanText}>
              Day {slotA.dayNumber || '?'} → Day {slotB.dayNumber || '?'} ({elapsed} day(s) elapsed)
            </Text>
          </View>
        )}

        <View style={styles.dualRow}>
          <TouchableOpacity style={styles.photoBox} onPress={() => pickPhoto('A')}>
            {slotA?.uri ? (
              <Image source={{ uri: slotA.uri }} style={styles.photoImg} />
            ) : (
              <Text style={styles.photoPlaceholder}>+ Photo A{'\n'}Baseline</Text>
            )}
            <Text style={styles.photoTag}>A</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.photoBox} onPress={() => pickPhoto('B')}>
            {slotB?.uri ? (
              <Image source={{ uri: slotB.uri }} style={styles.photoImg} />
            ) : (
              <Text style={styles.photoPlaceholder}>+ Photo B{'\n'}Current</Text>
            )}
            <Text style={[styles.photoTag, { color: '#B6FF2E' }]}>B</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.ghostBtn}
          onPress={() => { setSlotA(null); setSlotB(null); }}
        >
          <Text style={styles.ghostBtnText}>Wipe Session Preview</Text>
        </TouchableOpacity>
      </View>

      {/* Save Check-In Form */}
      <View style={styles.card}>
        <Text style={styles.eyebrow}>DAY-BY-DAY PROGRESS</Text>
        <Text style={styles.heading}>Save Check-In (Photo B)</Text>

        <View style={styles.inputRow}>
          <View style={styles.inputCol}>
            <Text style={styles.miniLbl}>Date (YYYY-MM-DD)</Text>
            <TextInput style={styles.input} value={date} onChangeText={setDate} placeholderTextColor="#667085" />
          </View>
          <View style={styles.inputCol}>
            <Text style={styles.miniLbl}>Label</Text>
            <TextInput style={styles.input} value={label} onChangeText={setLabel} placeholder="Week 4 Cut" placeholderTextColor="#667085" />
          </View>
        </View>
        <View style={styles.inputRow}>
          <View style={styles.inputCol}>
            <Text style={styles.miniLbl}>Weight (kg)</Text>
            <TextInput style={styles.input} value={weight} onChangeText={setWeight} keyboardType="numeric" placeholder="72.5" placeholderTextColor="#667085" />
          </View>
          <View style={styles.inputCol}>
            <Text style={styles.miniLbl}>Waist (cm)</Text>
            <TextInput style={styles.input} value={waist} onChangeText={setWaist} keyboardType="numeric" placeholder="81" placeholderTextColor="#667085" />
          </View>
        </View>

        <View style={styles.checklist}>
          {CHECKLIST_ITEMS.map((item) => {
            const on = checked.includes(item);
            return (
              <TouchableOpacity key={item} style={[styles.checkRow, on && styles.checkOn]} onPress={() => toggleCheck(item)}>
                <Text style={[styles.checkMark, on && { color: '#B6FF2E' }]}>{on ? '☑' : '☐'}</Text>
                <Text style={[styles.checkText, on && { color: '#F3F6FA' }]}>{item}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TextInput
          style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }]}
          multiline
          placeholder="Notes for this check-in..."
          placeholderTextColor="#667085"
          value={notes}
          onChangeText={setNotes}
        />

        <TouchableOpacity style={styles.primaryBtn} onPress={handleSave}>
          <Text style={styles.primaryBtnText}>
            {state.keepPhotosOnSave ? 'Save Check-In + Photo (+Streak)' : 'Save Data Only (+Streak)'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Body Metrics & Smart Cardio Advisor */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.heading}>Body Metrics &amp; Cardio Advisor</Text>
          <TouchableOpacity style={styles.ghostBtn} onPress={onOpenCardio}>
            <Text style={[styles.ghostBtnText, { color: '#2DD4BF' }]}>HIIT →</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.sub}>
          Quick stats give real BMI, US Navy Body Fat %, Lean/Fat Mass &amp; daily calories.
        </Text>

        <View style={styles.seg}>
          {['male', 'female'].map((sx) => (
            <TouchableOpacity
              key={sx}
              style={[styles.segBtn, { flex: 1, alignItems: 'center' }, (bp.sex || 'male') === sx && styles.segActive]}
              onPress={() => setBp({ sex: sx })}
            >
              <Text style={[styles.segText, (bp.sex || 'male') === sx && styles.segTextActive, { textTransform: 'capitalize' }]}>{sx}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.inputRow}>
          <View style={styles.inputCol}>
            <Text style={styles.miniLbl}>Age</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={String(bp.age || '')} onChangeText={(v) => setBp({ age: v })} placeholder="22" placeholderTextColor="#667085" />
          </View>
          <View style={styles.inputCol}>
            <Text style={styles.miniLbl}>Height (cm)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={String(bp.height || '')} onChangeText={(v) => setBp({ height: v })} placeholder="175" placeholderTextColor="#667085" />
          </View>
          <View style={styles.inputCol}>
            <Text style={styles.miniLbl}>Weight (kg)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={String(bp.weight || '')} onChangeText={(v) => setBp({ weight: v })} placeholder="72" placeholderTextColor="#667085" />
          </View>
        </View>
        <View style={styles.inputRow}>
          <View style={styles.inputCol}>
            <Text style={styles.miniLbl}>Waist (cm)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={String(bp.waist || '')} onChangeText={(v) => setBp({ waist: v })} placeholder="81" placeholderTextColor="#667085" />
          </View>
          <View style={styles.inputCol}>
            <Text style={styles.miniLbl}>Neck (cm)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={String(bp.neck || '')} onChangeText={(v) => setBp({ neck: v })} placeholder="38" placeholderTextColor="#667085" />
          </View>
          <View style={styles.inputCol}>
            <Text style={styles.miniLbl}>Hip (cm)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={String(bp.hip || '')} onChangeText={(v) => setBp({ hip: v })} placeholder="94" placeholderTextColor="#667085" />
          </View>
        </View>

        {metrics && (
          <>
            <View style={styles.kpiRow}>
              <View style={styles.kpiBox}>
                <Text style={styles.miniLbl}>BMI</Text>
                <Text style={styles.kpiNum}>{metrics.bmi.toFixed(1)}</Text>
                <Text style={styles.miniSub}>{metrics.bmiLabel}</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.miniLbl}>Est. Body Fat</Text>
                <Text style={[styles.kpiNum, { color: '#B6FF2E' }]}>{metrics.bf.toFixed(1)}%</Text>
                <Text style={styles.miniSub}>{metrics.bfSource}</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.miniLbl}>Lean / Fat (kg)</Text>
                <Text style={styles.kpiNum}>{metrics.leanKg.toFixed(1)} / {metrics.fatKg.toFixed(1)}</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.miniLbl}>Maintenance</Text>
                <Text style={styles.kpiNum}>{metrics.tdee} kcal</Text>
              </View>
            </View>

            <View style={styles.recBox}>
              <Text style={styles.recTitle}>
                {highBf
                  ? 'Recommended: Fat Loss (Zone 2 + Light HIIT)'
                  : modBf
                  ? 'Recommended: Body Recomp (Mixed Cardio)'
                  : 'Recommended: Conditioning & Lean Build'}
              </Text>
              <Text style={styles.sub}>
                {highBf
                  ? `Target ~${metrics.tdee - 450} kcal/day • 4× 35-min Zone 2 walks/incline + 1–2× 12-min HIIT/week + 9k–10k daily steps.`
                  : modBf
                  ? `Target ~${metrics.tdee - 250} kcal/day • 2× 25-min Zone 2 + 1–2× 15-min HIIT (Jump Rope / Mountain Climbers / Rowing).`
                  : `Target ~${metrics.tdee + 200} kcal/day • Keep cardio light: 2× 20-min Zone 2 or 1× sharp HIIT/week.`}
              </Text>
            </View>
          </>
        )}
      </View>

      {/* Saved Timeline */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.heading}>Saved Timeline</Text>
          {numbered.length > 0 && (
            <TouchableOpacity style={styles.ghostBtn} onPress={onDeleteAllCheckins}>
              <Text style={[styles.ghostBtnText, { color: '#FB7185' }]}>Delete All</Text>
            </TouchableOpacity>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {['All', ...POSES].map((f) => (
            <TouchableOpacity key={f} style={[styles.chip, timelineFilter === f && styles.chipActive]} onPress={() => setTimelineFilter(f)}>
              <Text style={[styles.chipText, timelineFilter === f && styles.chipTextActive]}>{f}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {filtered.length === 0 ? (
          <Text style={styles.empty}>No saved check-ins yet.</Text>
        ) : (
          [...filtered].reverse().map((rec) => (
            <View key={rec.id} style={styles.tlCard}>
              {rec.imageUri && <Image source={{ uri: rec.imageUri }} style={styles.tlThumb} />}
              <View style={{ flex: 1, gap: 4 }}>
                <View style={styles.rowBetween}>
                  <Text style={styles.tlDay}>DAY {rec.dayNumber} • {rec.pose}</Text>
                  <Text style={styles.miniLbl}>{rec.date}</Text>
                </View>
                <Text style={styles.tlTitle}>{rec.label || `${rec.pose} Check-In`}</Text>
                <Text style={styles.sub}>
                  {rec.weight !== null ? `Wt: ${rec.weight} kg  ` : ''}
                  {rec.waist !== null ? `Waist: ${rec.waist} cm  ` : ''}
                  {rec.imageUri ? '' : '(Data only)'}
                </Text>
                {rec.notes ? <Text style={styles.sub}>{rec.notes}</Text> : null}
                <View style={styles.tlActions}>
                  {rec.imageUri && (
                    <>
                      <TouchableOpacity style={styles.ghostBtn} onPress={() => setSlotA({ uri: rec.imageUri, date: rec.date, dayNumber: rec.dayNumber })}>
                        <Text style={styles.ghostBtnText}>Set A</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.ghostBtn} onPress={() => setSlotB({ uri: rec.imageUri, date: rec.date, dayNumber: rec.dayNumber })}>
                        <Text style={styles.ghostBtnText}>Set B</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.ghostBtn} onPress={() => onDeletePhotoOnly(rec.id)}>
                        <Text style={styles.ghostBtnText}>Del Photo</Text>
                      </TouchableOpacity>
                    </>
                  )}
                  <TouchableOpacity style={styles.ghostBtn} onPress={() => onDeleteCheckin(rec.id)}>
                    <Text style={[styles.ghostBtnText, { color: '#FB7185' }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12, paddingBottom: 40 },
  card: { backgroundColor: '#151A23', borderColor: '#232A37', borderWidth: 1, borderRadius: 16, padding: 15, gap: 10 },
  privacyCard: { borderColor: 'rgba(45, 212, 191, 0.35)' },
  privacyTitle: { color: '#F3F6FA', fontSize: 15, fontWeight: '800' },
  badgeTeal: { alignSelf: 'flex-start', backgroundColor: 'rgba(45, 212, 191, 0.14)', color: '#2DD4BF', fontSize: 11, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  eyebrow: { color: '#667085', fontSize: 10, fontWeight: '700', letterSpacing: 1.2 },
  heading: { color: '#F3F6FA', fontSize: 16, fontWeight: '800' },
  sub: { color: '#98A2B3', fontSize: 12, lineHeight: 17 },
  seg: { flexDirection: 'row', backgroundColor: '#0E1218', borderColor: '#232A37', borderWidth: 1, borderRadius: 10, padding: 3 },
  segBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 7 },
  segActive: { backgroundColor: '#252C3A' },
  segText: { color: '#98A2B3', fontSize: 11, fontWeight: '700' },
  segTextActive: { color: '#F3F6FA' },
  spanStrip: { backgroundColor: 'rgba(182, 255, 46, 0.1)', borderRadius: 10, padding: 8, alignItems: 'center' },
  spanText: { color: '#B6FF2E', fontWeight: '800', fontSize: 12 },
  dualRow: { flexDirection: 'row', gap: 10 },
  photoBox: { flex: 1, height: 180, backgroundColor: '#0E1218', borderColor: '#323C4E', borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  photoImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  photoPlaceholder: { color: '#667085', fontSize: 12, textAlign: 'center', fontWeight: '700' },
  photoTag: { position: 'absolute', top: 6, left: 6, backgroundColor: 'rgba(9,11,15,0.85)', color: '#F3F6FA', fontSize: 10, fontWeight: '800', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  inputRow: { flexDirection: 'row', gap: 8 },
  inputCol: { flex: 1, gap: 4 },
  miniLbl: { color: '#667085', fontSize: 10, fontWeight: '700' },
  input: { backgroundColor: '#0E1218', borderColor: '#232A37', borderWidth: 1, borderRadius: 10, color: '#F3F6FA', paddingHorizontal: 10, paddingVertical: 8, fontSize: 13 },
  checklist: { gap: 6 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 },
  checkOn: {},
  checkMark: { color: '#667085', fontSize: 15 },
  checkText: { color: '#98A2B3', fontSize: 12 },
  primaryBtn: { backgroundColor: '#B6FF2E', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: '#0B0E13', fontWeight: '800', fontSize: 14 },
  ghostBtn: { alignSelf: 'flex-start', backgroundColor: '#0E1218', borderColor: '#232A37', borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  ghostBtnText: { color: '#98A2B3', fontSize: 11, fontWeight: '700' },
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kpiBox: { width: '48.4%', backgroundColor: '#0E1218', borderColor: '#232A37', borderWidth: 1, borderRadius: 12, padding: 10 },
  kpiNum: { color: '#F3F6FA', fontSize: 18, fontWeight: '900', marginTop: 2 },
  miniSub: { color: '#667085', fontSize: 10, marginTop: 2 },
  recBox: { backgroundColor: 'rgba(45, 212, 191, 0.08)', borderColor: 'rgba(45, 212, 191, 0.35)', borderWidth: 1, borderRadius: 12, padding: 12, gap: 4 },
  recTitle: { color: '#2DD4BF', fontSize: 13, fontWeight: '800' },
  chipRow: { gap: 6, paddingVertical: 4 },
  chip: { backgroundColor: '#0E1218', borderColor: '#232A37', borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  chipActive: { backgroundColor: 'rgba(182, 255, 46, 0.14)', borderColor: 'rgba(182, 255, 46, 0.45)' },
  chipText: { color: '#98A2B3', fontSize: 11, fontWeight: '700' },
  chipTextActive: { color: '#B6FF2E' },
  empty: { color: '#667085', fontSize: 12, textAlign: 'center', paddingVertical: 14 },
  tlCard: { flexDirection: 'row', gap: 10, backgroundColor: '#0E1218', borderColor: '#232A37', borderWidth: 1, borderRadius: 12, padding: 10 },
  tlThumb: { width: 72, height: 96, borderRadius: 8 },
  tlDay: { color: '#B6FF2E', fontSize: 11, fontWeight: '800' },
  tlTitle: { color: '#F3F6FA', fontSize: 14, fontWeight: '700' },
  tlActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
});
