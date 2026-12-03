import React, { createContext, useContext, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { dailyReminderTimes, formatTime, positiveInteger } from './hydration';
import { supportsReminders } from './reminders';
import { Button, Choices, ErrorText, Icon, NumberField, Screen, Setting, Sheet, colors, styles } from './ui';

export const GotaContext = createContext(null);
const volumeFormat = new Intl.NumberFormat('pt-BR');
const dateFormat = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', weekday: 'long' });
const GLASSES = [150, 200, 250, 300, 350, 500, 'custom'];
const INTERVALS = [15, 30, 45, 60, 90, 120, 'custom'];
const MAX_RING_DIAMETER = 222;
const ml = (value) => `${volumeFormat.format(value)} ml`;
const intervalLabel = (value) => ({ 60: '1 hora', 90: '1 h 30 min', 120: '2 horas' })[value] ?? `${value} min`;
const choiceValue = (options, value) => options.includes(value) ? value : 'custom';

function AmountEditor({ title, label, initialValue = '', onClose, onSave, busy = false }) {
  const [value, setValue] = useState(String(initialValue));
  const [error, setError] = useState('');

  async function save() {
    const amount = positiveInteger(value);
    if (!amount) {
      setError('Informe um número inteiro maior que zero.');
      return;
    }
    try {
      await onSave(amount);
    } catch (failure) {
      setError(failure.message);
    }
  }

  return (
    <Sheet title={title} onClose={onClose}>
      <NumberField label={label} value={value} onChangeText={setValue} onSubmitEditing={busy ? undefined : save} />
      {error ? <ErrorText>{error}</ErrorText> : null}
      <Button title="Salvar" onPress={save} disabled={busy} />
    </Sheet>
  );
}

function IntakeEditor({ onClose, onSave }) {
  const [mode, setMode] = useState('add');
  const [drafts, setDrafts] = useState({ add: '', undo: '' });
  const [error, setError] = useState('');
  const adding = mode === 'add';

  function confirm() {
    const amount = positiveInteger(drafts[mode]);
    if (!amount) {
      setError('Informe uma quantidade inteira maior que zero.');
      return;
    }
    onSave(adding ? amount : -amount);
  }

  return (
    <Sheet title="Outra quantidade" onClose={onClose}>
      <View accessibilityRole="tablist" style={local.segment}>
        {[['add', 'Beber'], ['undo', 'Desfazer']].map(([key, label]) => {
          const selected = mode === key;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => { setMode(key); setError(''); }}
              style={[local.segmentButton, selected && local.segmentSelected]}
            >
              <Text style={[local.segmentText, selected && local.segmentTextSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      <NumberField
        label="Quantidade (ml)"
        value={drafts[mode]}
        onChangeText={(value) => setDrafts((previous) => ({ ...previous, [mode]: value }))}
        onSubmitEditing={confirm}
        placeholder="Ex.: 150"
      />
      {error ? <ErrorText>{error}</ErrorText> : null}
      <Button title={adding ? 'Adicionar água' : 'Retirar água'} onPress={confirm} />
    </Sheet>
  );
}

function ProgressRing({ amount, goal }) {
  const [diameter, setDiameter] = useState(0);
  const progress = amount / goal;
  const percent = Math.round(progress * 100);
  const rightAngle = Math.min(progress, 0.5) * 360;
  const leftAngle = Math.max(0, Math.min(progress - 0.5, 0.5)) * 360;

  return (
    <View
      accessible
      accessibilityLabel={`${percent}% da meta diária. ${ml(amount)} de ${ml(goal)}.`}
      style={local.progressCard}
    >
      <Text style={local.progressPercent}>{volumeFormat.format(percent)}%</Text>
      <Text style={local.progressCaption}>da meta diária</Text>
      <View
        style={local.ringSpace}
        onLayout={({ nativeEvent: { layout } }) => setDiameter(Math.min(layout.width, MAX_RING_DIAMETER))}
      >
        {diameter > 0 ? (
          <View style={[local.ring, { width: diameter, height: diameter, borderRadius: diameter / 2 }]}>
            {rightAngle > 0 ? (
              <View style={[local.ringHalf, local.rightHalf]}>
                <View style={[local.ringSpinner, local.rightSpinner, { transform: [{ rotate: `${rightAngle}deg` }] }]}>
                  <View style={[local.ringFill, local.leftHalf]} />
                </View>
              </View>
            ) : null}
            {leftAngle > 0 ? (
              <View style={[local.ringHalf, local.leftHalf]}>
                <View style={[local.ringSpinner, local.leftHalf, { transform: [{ rotate: `${leftAngle}deg` }] }]}>
                  <View style={[local.ringFill, local.rightHalf]} />
                </View>
              </View>
            ) : null}
            <View style={local.ringCenter}>
              <View style={local.ringIcon}><Icon name="water" size={23} /></View>
              <Text style={local.ringAmount} numberOfLines={1} adjustsFontSizeToFit>{ml(amount)}</Text>
              <Text style={local.ringGoal} numberOfLines={1} adjustsFontSizeToFit>de {ml(goal)}</Text>
            </View>
          </View>
        ) : null}
      </View>
      <Text style={[local.balance, amount >= goal && local.complete]}>
        {amount >= goal ? 'Meta do dia atingida!' : `Faltam ${ml(goal - amount)} para a meta`}
      </Text>
    </View>
  );
}

export function HydrationScreen(props) {
  const { amount, goal, glass, changeIntake, today, storageError } = useContext(GotaContext);
  const [editor, setEditor] = useState(false);
  const [year, month, day] = today.split('-').map(Number);
  const date = dateFormat.format(new Date(year, month - 1, day));

  return (
    <Screen {...props} title="Minha hidratação" subtitle={date.charAt(0).toUpperCase() + date.slice(1)} storageError={storageError}>
      <ProgressRing amount={amount} goal={goal} />
      <Button title={`Beber · ${ml(glass)}`} icon="water-outline" onPress={() => changeIntake(glass)} />
      <Button title="Outra quantidade" icon="add-circle-outline" secondary onPress={() => setEditor(true)} />
      {editor ? (
        <IntakeEditor
          onClose={() => setEditor(false)}
          onSave={(delta) => { changeIntake(delta); setEditor(false); }}
        />
      ) : null}
    </Screen>
  );
}

export function SettingsScreen(props) {
  const { goal, glass, setGoal, setGlass, storageError } = useContext(GotaContext);
  const [editor, setEditor] = useState('');
  const close = () => setEditor('');

  return (
    <Screen {...props} title="Configurações" subtitle="Ajuste sua meta diária e o volume do seu copo." storageError={storageError}>
      <Setting icon="flag-outline" title="Meta diária" value={ml(goal)} onPress={() => setEditor('goal')} />
      <Setting icon="cafe-outline" title="Quantidade por copo" value={ml(glass)} dropdown onPress={() => setEditor('glass')} />
      {editor === 'goal' ? (
        <AmountEditor title="Meta diária" label="Meta (ml)" initialValue={goal} onClose={close} onSave={(value) => { setGoal(value); close(); }} />
      ) : null}
      {editor === 'glass' ? (
        <Sheet title="Quantidade por copo" onClose={close}>
          <Choices
            choices={GLASSES}
            value={choiceValue(GLASSES, glass)}
            label={(value) => value === 'custom' ? 'Personalizada' : ml(value)}
            onSelect={(value) => {
              if (value === 'custom') setEditor('custom');
              else { setGlass(value); close(); }
            }}
          />
        </Sheet>
      ) : null}
      {editor === 'custom' ? (
        <AmountEditor title="Quantidade personalizada" label="Quantidade por copo (ml)" initialValue={glass} onClose={close} onSave={(value) => { setGlass(value); close(); }} />
      ) : null}
    </Screen>
  );
}

function TimeEditor({ title, time, onClose, onSave, busy }) {
  const [initialHour, initialMinute] = formatTime(time).split(':');
  const [hour, setHour] = useState(initialHour);
  const [minute, setMinute] = useState(initialMinute);
  const [error, setError] = useState('');

  async function save() {
    if (!/^\d{1,2}$/.test(hour) || !/^\d{1,2}$/.test(minute) || Number(hour) > 23 || Number(minute) > 59) {
      setError('Informe uma hora de 00 a 23 e minutos de 00 a 59.');
      return;
    }
    try {
      await onSave(Number(hour) * 60 + Number(minute));
    } catch (failure) {
      setError(failure.message);
    }
  }

  return (
    <Sheet title={title} onClose={onClose}>
      <View style={local.timeFields}>
        <View style={local.timeField}><NumberField label="Hora" value={hour} onChangeText={setHour} maxLength={2} /></View>
        <View style={local.timeField}><NumberField label="Minutos" value={minute} onChangeText={setMinute} maxLength={2} onSubmitEditing={busy ? undefined : save} /></View>
      </View>
      {error ? <ErrorText>{error}</ErrorText> : null}
      <Button title="Salvar horário" disabled={busy} onPress={save} />
    </Sheet>
  );
}

export function RemindersScreen(props) {
  const { reminders, changeReminders, reminderBusy, storageError } = useContext(GotaContext);
  const [editor, setEditor] = useState('');
  const [error, setError] = useState('');
  const [choiceError, setChoiceError] = useState('');
  const { enabled, start, end, interval } = reminders;
  const reminderCount = dailyReminderTimes(reminders).length;

  function open(next) {
    setError('');
    setChoiceError('');
    setEditor(next);
  }

  function close() {
    if (!reminderBusy) setEditor('');
  }

  async function update(patch) {
    if (await changeReminders({ ...reminders, ...patch })) setEditor('');
  }

  return (
    <Screen {...props} title="Notificações" subtitle="Escolha quando o celular deve lembrar você de beber água." storageError={storageError}>
      <View style={styles.setting}>
        <View style={styles.settingIcon}><Icon name="notifications-outline" size={21} /></View>
        <View style={styles.settingCopy}>
          <Text style={styles.settingTitle}>Ativar lembretes</Text>
          <Text style={styles.settingValue}>
            {reminderBusy ? 'Atualizando…' : enabled ? `${reminderCount} por dia` : 'Desativados'}
          </Text>
        </View>
        <Switch
          accessibilityLabel="Ativar lembretes"
          value={enabled}
          disabled={reminderBusy || !supportsReminders}
          trackColor={{ true: colors.blue }}
          onValueChange={(value) => {
            setError('');
            update({ enabled: value }).catch((failure) => setError(failure.message));
          }}
        />
      </View>
      {!supportsReminders ? (
        <Text style={styles.settingValue}>Abra no Expo Go em um celular para ativar as notificações.</Text>
      ) : null}
      {error ? <ErrorText>{error}</ErrorText> : null}
      <Setting icon="sunny-outline" title="Horário inicial" value={formatTime(start)} disabled={reminderBusy} onPress={() => open('start')} />
      <Setting icon="moon-outline" title="Horário final" value={formatTime(end)} disabled={reminderBusy} onPress={() => open('end')} />
      <Setting icon="timer-outline" title="Intervalo" value={intervalLabel(interval)} disabled={reminderBusy} dropdown onPress={() => open('interval')} />
      {end < start ? (
        <Text style={styles.settingValue}>O horário final é no dia seguinte.</Text>
      ) : null}
      {editor === 'start' || editor === 'end' ? (
        <TimeEditor
          key={editor}
          title={editor === 'start' ? 'Horário inicial' : 'Horário final'}
          time={reminders[editor]}
          busy={reminderBusy}
          onClose={close}
          onSave={(value) => update({ [editor]: value })}
        />
      ) : null}
      {editor === 'interval' ? (
        <Sheet title="Intervalo entre lembretes" onClose={close}>
          <Choices
            choices={INTERVALS}
            value={choiceValue(INTERVALS, interval)}
            label={(value) => value === 'custom' ? 'Personalizada' : intervalLabel(value)}
            onSelect={(value) => {
              if (reminderBusy) return;
              setChoiceError('');
              if (value === 'custom') setEditor('custom');
              else update({ interval: value }).catch((failure) => setChoiceError(failure.message));
            }}
          />
          {choiceError ? <ErrorText>{choiceError}</ErrorText> : null}
        </Sheet>
      ) : null}
      {editor === 'custom' ? (
        <AmountEditor
          title="Intervalo personalizado"
          label="Intervalo (minutos)"
          initialValue={interval}
          busy={reminderBusy}
          onClose={close}
          onSave={(value) => update({ interval: value })}
        />
      ) : null}
    </Screen>
  );
}

const local = StyleSheet.create({
  progressCard: { backgroundColor: colors.white, borderRadius: 26, borderWidth: 1, borderColor: colors.line, alignItems: 'center', paddingVertical: 18, paddingHorizontal: 16, marginBottom: 4 },
  progressPercent: { color: colors.blue, fontWeight: '800', fontSize: 34, letterSpacing: -0.9, textAlign: 'center' },
  progressCaption: { color: colors.muted, fontSize: 14, marginTop: 1 },
  ringSpace: { alignSelf: 'stretch', alignItems: 'center', marginVertical: 14 },
  ring: { overflow: 'hidden', backgroundColor: colors.blueTint },
  ringHalf: { position: 'absolute', top: 0, bottom: 0, width: '50%', overflow: 'hidden' },
  leftHalf: { left: 0 },
  rightHalf: { right: 0 },
  ringSpinner: { position: 'absolute', top: 0, bottom: 0, width: '200%' },
  rightSpinner: { left: '-100%' },
  ringFill: { position: 'absolute', top: 0, bottom: 0, width: '50%', backgroundColor: colors.blue },
  ringCenter: { flex: 1, margin: 14, borderRadius: 999, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 15, gap: 4 },
  ringIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.blueTint, alignItems: 'center', justifyContent: 'center', marginBottom: 1 },
  ringAmount: { color: colors.ink, fontSize: 30, fontWeight: '800', textAlign: 'center' },
  ringGoal: { color: colors.muted, fontSize: 14, textAlign: 'center' },
  balance: { color: colors.muted, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  complete: { color: colors.aqua },
  segment: { flexDirection: 'row', gap: 4, backgroundColor: colors.paper, padding: 4, borderRadius: 12 },
  segmentButton: { flex: 1, minHeight: 44, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segmentSelected: { backgroundColor: colors.blueTint },
  segmentText: { color: colors.muted, fontSize: 15, fontWeight: '700' },
  segmentTextSelected: { color: colors.blue },
  timeFields: { flexDirection: 'row', gap: 12 },
  timeField: { flex: 1 },
});
