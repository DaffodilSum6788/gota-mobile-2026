import React from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export const colors = {
  paper: '#F3F7FB',
  white: '#FFFFFF',
  ink: '#122A44',
  muted: '#506781',
  blue: '#1259CA',
  pressed: '#0D439C',
  blueTint: '#EAF2FF',
  line: '#DAE5F0',
  alert: '#A42837',
  aqua: '#087B81',
};

const tabs = [
  { route: 'Reminders', title: 'Notificações', icon: 'notifications' },
  { route: 'Hydration', title: 'Hidratação', icon: 'water' },
  { route: 'Settings', title: 'Configurações', icon: 'settings' },
];

export function Icon({ name, size = 22, color = colors.blue }) {
  return <Ionicons name={name} size={size} color={color} aria-hidden accessible={false} />;
}

export function Screen({ navigation, route, title, subtitle, storageError, children }) {
  function openTab(next) {
    if (next === route.name) return;
    if (route.name === 'Hydration') navigation.navigate(next);
    else if (next === 'Hydration') navigation.popTo(next);
    else navigation.replace(next);
  }

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.brand}>
          <View style={styles.brandIcon}><Icon name="water" size={17} color={colors.white} /></View>
          <Text style={styles.brandName}>Gota</Text>
        </View>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        {storageError ? <ErrorText>{storageError}</ErrorText> : null}
        {children}
      </ScrollView>
      <View style={styles.footer}>
        <View accessibilityRole="tablist" style={styles.tabs}>
          {tabs.map((tab) => {
            const selected = route.name === tab.route;
            return (
              <Pressable
                key={tab.route}
                accessibilityRole="tab"
                accessibilityLabel={tab.title}
                accessibilityState={{ selected }}
                onPress={() => openTab(tab.route)}
                style={({ pressed }) => [styles.tab, pressed && styles.tabPressed]}
              >
                <View style={[styles.tabIcon, selected && styles.tabIconSelected]}>
                  <Icon name={selected ? tab.icon : `${tab.icon}-outline`} color={selected ? colors.blue : colors.muted} />
                </View>
                <Text style={[styles.tabLabel, selected && styles.tabLabelSelected]}>{tab.title}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

export function Button({ title, icon, onPress, secondary = false, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.buttonSecondary,
        pressed && (secondary ? styles.tabPressed : styles.buttonPressed),
        disabled && styles.disabled,
      ]}
    >
      {icon ? <Icon name={icon} size={20} color={secondary ? colors.blue : colors.white} /> : null}
      <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{title}</Text>
    </Pressable>
  );
}

export function ErrorText({ children }) {
  return <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{children}</Text>;
}

export function Sheet({ title, onClose, children }) {
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.overlay}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={onClose} />
        <View accessibilityViewIsModal style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text accessibilityRole="header" style={styles.sheetTitle}>{title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={onClose} style={styles.close}>
              <Icon name="close" color={colors.ink} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetBody}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function NumberField({ label, value, onChangeText, maxLength, placeholder, onSubmitEditing }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType="number-pad"
        value={value}
        maxLength={maxLength}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        returnKeyType="done"
        selectTextOnFocus
        style={styles.input}
      />
    </View>
  );
}

export function Setting({ icon, title, value, onPress, dropdown = false, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${value}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.setting, pressed && styles.tabPressed, disabled && styles.disabled]}
    >
      <View style={styles.settingIcon}><Icon name={icon} size={21} /></View>
      <View style={styles.settingCopy}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingValue}>{value}</Text>
      </View>
      <Icon name={dropdown ? 'chevron-down' : 'chevron-forward'} size={18} color={colors.muted} />
    </Pressable>
  );
}

export function Choices({ choices, value, onSelect, label }) {
  return (
    <View accessibilityRole="radiogroup">
      {choices.map((choice) => {
        const selected = choice === value;
        return (
          <Pressable
            key={choice}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onSelect(choice)}
            style={({ pressed }) => [styles.option, (pressed || selected) && styles.tabPressed]}
          >
            <Text style={styles.settingTitle}>{label(choice)}</Text>
            {selected ? <Icon name="checkmark" size={20} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { width: '100%', maxWidth: 496, alignSelf: 'center', paddingHorizontal: 24, paddingTop: 22, paddingBottom: 24, gap: 12 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  brandIcon: { width: 32, height: 32, borderRadius: 11, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  brandName: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  title: { color: colors.ink, fontSize: 34, fontWeight: '800', letterSpacing: -1.3 },
  subtitle: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: -7, marginBottom: 8 },
  footer: { backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.line },
  tabs: { width: '100%', maxWidth: 496, alignSelf: 'center', flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 5 },
  tab: { flex: 1, minHeight: 57, alignItems: 'center', justifyContent: 'center', borderRadius: 15, gap: 3 },
  tabPressed: { backgroundColor: colors.blueTint },
  tabIcon: { width: 54, height: 29, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabIconSelected: { backgroundColor: colors.blueTint },
  tabLabel: { color: colors.muted, fontWeight: '600', fontSize: 12, textAlign: 'center' },
  tabLabelSelected: { color: colors.blue, fontWeight: '800' },
  button: { minHeight: 54, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, backgroundColor: colors.blue },
  buttonPressed: { backgroundColor: colors.pressed },
  buttonSecondary: { borderColor: colors.line, borderWidth: 1, backgroundColor: colors.white },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  buttonTextSecondary: { color: colors.blue },
  disabled: { opacity: 0.55 },
  error: { color: colors.alert, fontSize: 14, lineHeight: 20 },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#122A4470', padding: 18 },
  sheet: { width: '100%', maxWidth: 430, maxHeight: '92%', backgroundColor: colors.white, borderRadius: 24, padding: 18 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 },
  sheetTitle: { flex: 1, color: colors.ink, fontSize: 23, fontWeight: '800' },
  close: { backgroundColor: colors.paper, borderRadius: 13, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  sheetBody: { gap: 12, padding: 2 },
  field: { gap: 6 },
  fieldLabel: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  input: { minHeight: 51, color: colors.ink, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 13, borderRadius: 12, fontSize: 17 },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, minHeight: 72, borderRadius: 17, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  settingIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.blueTint, alignItems: 'center', justifyContent: 'center' },
  settingCopy: { flex: 1, gap: 3 },
  settingTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  settingValue: { color: colors.muted, fontSize: 14, lineHeight: 19 },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 46, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
});
