import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleProp, Switch, Text, TextInput,
  TextInputProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { c, radius, tintFor } from './theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function H1({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[{ fontSize: 28, lineHeight: 34, fontWeight: '700', color: c.ink, letterSpacing: -0.4 }, style]}>{children}</Text>;
}
export function H2({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[{ fontSize: 19, lineHeight: 25, fontWeight: '700', color: c.ink }, style]}>{children}</Text>;
}
export function P({ children, style, dim, small }: { children: React.ReactNode; style?: StyleProp<TextStyle>; dim?: boolean; small?: boolean }) {
  return (
    <Text style={[{ fontSize: small ? 13 : 16, lineHeight: small ? 18 : 23, color: dim ? c.sub : c.ink }, style]}>{children}</Text>
  );
}
export function Label({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={[{ fontSize: 12, fontWeight: '700', letterSpacing: 0.8, color: c.faint, textTransform: 'uppercase' }, style]}>
      {children}
    </Text>
  );
}

type ScreenProps = {
  title?: string;
  back?: boolean;
  close?: boolean;
  right?: React.ReactNode;
  footer?: React.ReactNode;
  scroll?: boolean;
  dark?: boolean;
  pad?: boolean;
  children: React.ReactNode;
  progress?: number;
  onBack?: () => void;
};

export function Screen({ title, back, close, right, footer, scroll = true, dark, pad = true, children, progress, onBack }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const bg = dark ? c.night : c.bg;
  const fg = dark ? '#fff' : c.ink;
  const showHeader = back || close || title || right || progress !== undefined;
  const body = (
    <View style={{ paddingHorizontal: pad ? 20 : 0, paddingTop: showHeader ? 8 : 16, paddingBottom: 28, gap: 16, flexGrow: 1 }}>
      {children}
    </View>
  );
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: bg }}>
      <View style={{ flex: 1, paddingTop: insets.top }}>
        {showHeader ? (
          <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 }}>
            <View style={{ width: 44 }}>
              {back || close ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={close ? 'Close' : 'Back'}
                  hitSlop={8}
                  onPress={onBack ?? goBack}
                  style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={close ? 'close' : 'chevron-back'} size={26} color={fg} />
                </Pressable>
              ) : null}
            </View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              {progress !== undefined ? (
                <ProgressBar value={progress} />
              ) : title ? (
                <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '600', color: fg }}>{title}</Text>
              ) : null}
            </View>
            <View style={{ minWidth: 44, alignItems: 'flex-end' }}>{right}</View>
          </View>
        ) : null}
        {scroll ? (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
            {body}
          </ScrollView>
        ) : (
          <View style={{ flex: 1 }}>{body}</View>
        )}
        {footer ? (
          <View
            style={{
              paddingHorizontal: 20, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 16), gap: 10,
              backgroundColor: bg, borderTopWidth: dark ? 0 : 1, borderTopColor: c.line,
            }}>
            {footer}
          </View>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <View style={{ height: 6, width: '100%', borderRadius: 3, backgroundColor: c.line, overflow: 'hidden' }}>
      <View style={{ height: 6, width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`, backgroundColor: c.primary, borderRadius: 3 }} />
    </View>
  );
}

type BtnProps = {
  label: string;
  onPress?: () => void;
  kind?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'dangerGhost' | 'light' | 'outlineLight';
  disabled?: boolean;
  icon?: IconName;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, kind = 'primary', disabled, icon, small, style }: BtnProps) {
  const map = {
    primary: { bg: c.primary, fg: '#fff', border: c.primary },
    secondary: { bg: c.surface, fg: c.ink, border: c.line },
    ghost: { bg: 'transparent', fg: c.primary, border: 'transparent' },
    danger: { bg: c.danger, fg: '#fff', border: c.danger },
    dangerGhost: { bg: 'transparent', fg: c.danger, border: 'transparent' },
    light: { bg: '#fff', fg: c.night, border: '#fff' },
    outlineLight: { bg: 'transparent', fg: '#fff', border: 'rgba(255,255,255,0.45)' },
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: small ? 40 : 54, paddingHorizontal: small ? 16 : 20, borderRadius: radius.pill, backgroundColor: map.bg,
          borderWidth: 1, borderColor: map.border, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8,
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
        },
        style,
      ]}>
      {icon ? <Ionicons name={icon} size={small ? 16 : 19} color={map.fg} /> : null}
      <Text style={{ color: map.fg, fontSize: small ? 14 : 16, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style, onPress, tint }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; tint?: string }) {
  const base: ViewStyle = {
    backgroundColor: tint ?? c.surface, borderRadius: radius.md, padding: 16, borderWidth: tint ? 0 : 1, borderColor: c.line, gap: 10,
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [base, { opacity: pressed ? 0.85 : 1 }, style]}>
      {children}
    </Pressable>
  );
}

export function Chip({ label, active, onPress, small, icon }: { label: string; active?: boolean; onPress?: () => void; small?: boolean; icon?: IconName }) {
  const content = (
    <>
      {icon ? <Ionicons name={icon} size={13} color={active ? '#fff' : c.sub} /> : null}
      <Text style={{ fontSize: small ? 12 : 14, fontWeight: '600', color: active ? '#fff' : c.ink }}>{label}</Text>
    </>
  );
  const style: ViewStyle = {
    paddingHorizontal: small ? 10 : 14, paddingVertical: small ? 5 : 9, borderRadius: radius.pill, flexDirection: 'row', gap: 5, alignItems: 'center',
    backgroundColor: active ? c.primary : onPress ? c.surface : '#F1ECE3', borderWidth: 1, borderColor: active ? c.primary : onPress ? c.line : '#F1ECE3',
  };
  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!active }} onPress={onPress} style={style}>
      {content}
    </Pressable>
  );
}

export function Chips({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}

export function Option({ label, emoji, selected, onPress, multi }: { label: string; emoji?: string; selected?: boolean; onPress: () => void; multi?: boolean }) {
  return (
    <Pressable
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: !!selected }}
      onPress={onPress}
      style={{
        minHeight: 58, borderRadius: radius.md, borderWidth: 2, borderColor: selected ? c.primary : c.line, backgroundColor: selected ? c.primarySoft : c.surface,
        paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12,
      }}>
      {emoji ? <Text style={{ fontSize: 22 }}>{emoji}</Text> : null}
      <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: c.ink }}>{label}</Text>
      <View
        style={{
          width: 24, height: 24, borderRadius: multi ? 7 : 12, borderWidth: 2, borderColor: selected ? c.primary : c.line,
          backgroundColor: selected ? c.primary : 'transparent', alignItems: 'center', justifyContent: 'center',
        }}>
        {selected ? <Ionicons name="checkmark" size={15} color="#fff" /> : null}
      </View>
    </Pressable>
  );
}

export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tintFor(name), alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size * 0.36, fontWeight: '700', color: c.ink }}>{initials}</Text>
    </View>
  );
}

export function IconBadge({ icon, tint = c.primarySoft, size = 44, color = c.ink }: { icon: IconName; tint?: string; size?: number; color?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3.2, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={size * 0.5} color={color} />
    </View>
  );
}

export function Field({ label, error, style, ...rest }: TextInputProps & { label?: string; error?: string }) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={{ fontSize: 14, fontWeight: '600', color: c.ink }}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={c.faint}
        accessibilityLabel={label}
        {...rest}
        style={[
          {
            minHeight: rest.multiline ? 110 : 52, borderRadius: radius.md, borderWidth: 1.5, borderColor: error ? c.danger : c.line, backgroundColor: c.surface,
            paddingHorizontal: 14, paddingVertical: rest.multiline ? 12 : 0, fontSize: 16, color: c.ink, textAlignVertical: rest.multiline ? 'top' : 'center',
          },
          style,
        ]}
      />
      {error ? <Text style={{ fontSize: 13, color: c.danger }}>{error}</Text> : null}
    </View>
  );
}

export function Row({ icon, label, detail, value, onPress, danger, last }: { icon?: IconName; label: string; detail?: string; value?: string; onPress?: () => void; danger?: boolean; last?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={!onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
      {icon ? <Ionicons name={icon} size={21} color={danger ? c.danger : c.sub} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '500', color: danger ? c.danger : c.ink }}>{label}</Text>
        {detail ? <Text style={{ fontSize: 13, color: c.sub, marginTop: 2 }}>{detail}</Text> : null}
      </View>
      {value ? <Text style={{ fontSize: 15, color: c.sub }}>{value}</Text> : null}
      {onPress && !danger ? <Ionicons name="chevron-forward" size={18} color={c.faint} /> : null}
    </Pressable>
  );
}

export function ToggleRow({ label, detail, value, onChange, last, disabled }: { label: string; detail?: string; value: boolean; onChange: (v: boolean) => void; last?: boolean; disabled?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '500', color: c.ink }}>{label}</Text>
        {detail ? <Text style={{ fontSize: 13, color: c.sub, marginTop: 2, lineHeight: 18 }}>{detail}</Text> : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ true: c.primary, false: '#D8D2C6' }}
        thumbColor="#fff"
        {...(Platform.OS === 'web' ? ({ activeThumbColor: '#fff' } as object) : {})}
      />
    </View>
  );
}

export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title?: string; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Dismiss" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(20,32,28,0.45)' }} />
      <View
        style={{
          backgroundColor: c.bg, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: 20,
          paddingBottom: Math.max(insets.bottom, 20), gap: 14, width: '100%', maxWidth: 480, alignSelf: 'center',
        }}>
        <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: c.line }} />
        {title ? <H2>{title}</H2> : null}
        {children}
      </View>
    </Modal>
  );
}

export function Notice({ icon = 'information-circle-outline', children, tint = c.sunSoft }: { icon?: IconName; children: React.ReactNode; tint?: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, backgroundColor: tint, borderRadius: radius.md, padding: 14, alignItems: 'flex-start' }}>
      <Ionicons name={icon} size={20} color={c.ink} style={{ marginTop: 1 }} />
      <Text style={{ flex: 1, fontSize: 14, lineHeight: 20, color: c.ink }}>{children}</Text>
    </View>
  );
}

// Shown on every therapy and community screen (Flow 15 entry point).
export function CrisisBanner() {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/crisis')}
      style={{ backgroundColor: c.sky, borderRadius: radius.md, padding: 14, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <Ionicons name="medkit-outline" size={20} color={c.ink} />
      <Text style={{ flex: 1, fontSize: 14, lineHeight: 19, color: c.ink }}>
        In crisis or thinking about harming yourself? <Text style={{ fontWeight: '700', textDecorationLine: 'underline' }}>Get help now</Text>
      </Text>
    </Pressable>
  );
}

export function Empty({ icon, title, body, action }: { icon: IconName; title: string; body: string; action?: React.ReactNode }) {
  return (
    <View style={{ alignItems: 'center', gap: 10, paddingVertical: 28, paddingHorizontal: 12 }}>
      <IconBadge icon={icon} size={56} />
      <H2 style={{ textAlign: 'center' }}>{title}</H2>
      <P dim style={{ textAlign: 'center' }}>{body}</P>
      {action}
    </View>
  );
}

export function Toast({ text }: { text: string | null }) {
  const insets = useSafeAreaInsets();
  if (!text) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: insets.top + 8, left: 0, right: 0, alignItems: 'center', zIndex: 20 }}>
      <View style={{ backgroundColor: c.night, borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Ionicons name="checkmark-circle" size={18} color="#8FD3B4" />
        <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>{text}</Text>
      </View>
    </View>
  );
}

export function useToast() {
  const [text, setText] = React.useState<string | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = React.useCallback((t: string) => {
    setText(t);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setText(null), 2400);
  }, []);
  React.useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return { text, show };
}
