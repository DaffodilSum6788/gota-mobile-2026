import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, StatusBar, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DEFAULT_REMINDERS, dailyReminderTimes, localDay } from './hydration';
import { clearReminders, requestReminderPermission, scheduleReminders, supportsReminders } from './reminders';
import { GotaContext, HydrationScreen, RemindersScreen, SettingsScreen } from './screens';
import { colors } from './ui';

const STORAGE_KEY = '@gota/hydration/v1';
const initialData = {
  goal: 2000,
  glass: 250,
  intake: { day: '', amount: 0 },
  reminders: DEFAULT_REMINDERS,
};
const Stack = createNativeStackNavigator();
const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.blue, background: colors.paper },
};

export default function App() {
  const [data, setData] = useState(initialData);
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState('');
  const [today, setToday] = useState(localDay);
  const [reminderBusy, setReminderBusy] = useState(false);
  const savingReminders = useRef(false);
  const storageQueue = useRef(Promise.resolve());
  const restoredData = useRef(initialData);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (active && stored) {
          const parsed = JSON.parse(stored);
          restoredData.current = {
            ...initialData,
            ...parsed,
            reminders: { ...DEFAULT_REMINDERS, ...parsed.reminders },
          };
          setData(restoredData.current);
        }
      } catch {
        if (active) setStorageError('Não foi possível ler os dados salvos.');
      } finally {
        if (active) setLoaded(true);
      }
    }
    restore();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!loaded || data === restoredData.current) return;
    const serialized = JSON.stringify(data);
    storageQueue.current = storageQueue.current.then(async () => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, serialized);
        setStorageError('');
      } catch {
        setStorageError('Não foi possível salvar os dados neste dispositivo.');
      }
    });
  }, [data, loaded]);

  useEffect(() => {
    const refreshDay = () => setToday(localDay());
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshDay();
    });
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const timer = setTimeout(refreshDay, midnight - now);
    return () => {
      subscription.remove();
      clearTimeout(timer);
    };
  }, [today]);

  function changeIntake(delta) {
    const day = localDay();
    setToday(day);
    setData((previous) => {
      const amount = previous.intake.day === day ? previous.intake.amount : 0;
      return {
        ...previous,
        intake: { day, amount: Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, amount + delta)) },
      };
    });
  }

  async function changeReminders(next) {
    if (savingReminders.current) return false;
    savingReminders.current = true;
    setReminderBusy(true);
    const previous = data.reminders;
    try {
      const times = dailyReminderTimes(next);
      if (next.enabled && !supportsReminders) {
        throw new Error('Abra o projeto no Expo Go para receber lembretes no celular.');
      }
      if (next.enabled) await requestReminderPermission();
      if (supportsReminders && (previous.enabled || next.enabled)) {
        await clearReminders();
        if (next.enabled) {
          try {
            await scheduleReminders(times);
          } catch {
            let restored = false;
            try {
              await clearReminders();
              if (previous.enabled) {
                await scheduleReminders(dailyReminderTimes(previous));
                restored = true;
              }
            } catch {
              // The switch must reflect that the previous schedule could not be restored.
            }
            if (previous.enabled && !restored) {
              setData((current) => ({ ...current, reminders: { ...previous, enabled: false } }));
            }
            throw new Error(restored
              ? 'Não foi possível alterar os lembretes. Os horários anteriores foram mantidos.'
              : 'Não foi possível agendar os lembretes no dispositivo.');
          }
        }
      }
      setData((current) => ({ ...current, reminders: next }));
      return true;
    } finally {
      savingReminders.current = false;
      setReminderBusy(false);
    }
  }

  const value = {
    ...data,
    today,
    amount: data.intake.day === today ? data.intake.amount : 0,
    changeIntake,
    setGoal: (goal) => setData((previous) => ({ ...previous, goal })),
    setGlass: (glass) => setData((previous) => ({ ...previous, glass })),
    changeReminders,
    reminderBusy,
    storageError,
  };

  return (
    <SafeAreaProvider style={{ backgroundColor: colors.paper }}>
      <StatusBar barStyle="dark-content" />
      {loaded ? (
        <GotaContext.Provider value={value}>
          <NavigationContainer theme={theme}>
            <Stack.Navigator initialRouteName="Hydration" screenOptions={{ headerShown: false, animation: 'none' }}>
              <Stack.Screen name="Hydration" component={HydrationScreen} />
              <Stack.Screen name="Reminders" component={RemindersScreen} />
              <Stack.Screen name="Settings" component={SettingsScreen} />
            </Stack.Navigator>
          </NavigationContainer>
        </GotaContext.Provider>
      ) : (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <ActivityIndicator accessibilityLabel="Carregando" color={colors.blue} />
        </View>
      )}
    </SafeAreaProvider>
  );
}
