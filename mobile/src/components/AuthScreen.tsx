import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { useGardenStore } from '../store/useGardenStore';
import { authLoginSchema, authRegisterSchema } from '../validation/schemas';
import { Colors, Radius, Spacing } from '../theme/tokens';

interface AuthFormValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const signIn = useGardenStore((s) => s.signIn);
  const signUp = useGardenStore((s) => s.signUp);

  const isRegister = mode === 'register';

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AuthFormValues>({
    resolver: zodResolver(isRegister ? authRegisterSchema : authLoginSchema) as never,
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const switchMode = () => {
    const nextMode = isRegister ? 'login' : 'register';
    setMode(nextMode);
    reset({ name: '', email: '', password: '', confirmPassword: '' });
  };

  const onSubmit = async (values: AuthFormValues) => {
    try {
      if (isRegister) {
        await signUp({
          name: values.name,
          email: values.email,
          password: values.password,
        });
      } else {
        await signIn({
          email: values.email,
          password: values.password,
        });
      }
    } catch (err) {
      Alert.alert(
        isRegister ? 'Sign up failed' : 'Sign in failed',
        err instanceof Error ? err.message : 'Please check your details and try again.',
      );
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <Ionicons name="leaf" size={20} color={Colors.white} />
          </View>
          <Text style={styles.brandText}>verdant</Text>
        </View>

        <View style={styles.heroCard}>
          <Text style={styles.eyebrow}>YOUR PERSONAL PLANT JOURNAL</Text>
          <Text style={styles.title}>
            {isRegister ? 'Start your garden' : 'Welcome back'}
          </Text>
          <Text style={styles.subtitle}>
            {isRegister
              ? 'A thoughtful offline-first home for every leaf, task, and growing season.'
              : 'Your plants have been waiting for you.'}
          </Text>
        </View>

        <View style={styles.formCard}>
          {isRegister ? (
            <>
              <FieldLabel label="Full name" error={errors.name?.message} />
              <Controller
                control={control}
                name="name"
                render={({ field: { value, onChange } }) => (
                  <TextInput
                    style={styles.input}
                    value={value}
                    onChangeText={onChange}
                    placeholder="Jamie Green"
                    placeholderTextColor={Colors.textMuted}
                    autoCapitalize="words"
                  />
                )}
              />
            </>
          ) : null}

          <FieldLabel label="Email address" error={errors.email?.message} />
          <Controller
            control={control}
            name="email"
            render={({ field: { value, onChange } }) => (
              <TextInput
                style={styles.input}
                value={value}
                onChangeText={onChange}
                placeholder="you@example.com"
                placeholderTextColor={Colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            )}
          />

          <FieldLabel label="Password" error={errors.password?.message} />
          <View style={styles.passwordWrap}>
            <Controller
              control={control}
              name="password"
              render={({ field: { value, onChange } }) => (
                <TextInput
                  style={styles.passwordInput}
                  value={value}
                  onChangeText={onChange}
                  placeholder="At least 8 characters"
                  placeholderTextColor={Colors.textMuted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
              )}
            />
            <Pressable hitSlop={8} onPress={() => setShowPassword((v) => !v)}>
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={Colors.textMuted}
              />
            </Pressable>
          </View>

          {isRegister ? (
            <>
              <FieldLabel label="Confirm password" error={errors.confirmPassword?.message} />
              <Controller
                control={control}
                name="confirmPassword"
                render={({ field: { value, onChange } }) => (
                  <TextInput
                    style={styles.input}
                    value={value}
                    onChangeText={onChange}
                    placeholder="Enter your password again"
                    placeholderTextColor={Colors.textMuted}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                  />
                )}
              />
            </>
          ) : null}

          <Pressable
            style={styles.submitBtn}
            onPress={handleSubmit(onSubmit)}
            disabled={isSubmitting}
          >
            <Text style={styles.submitText}>
              {isSubmitting ? 'One moment...' : isRegister ? 'Create account' : 'Sign in'}
            </Text>
            <Ionicons name="arrow-forward" size={17} color={Colors.white} />
          </Pressable>

          <View style={styles.switchRow}>
            <Text style={styles.switchPrompt}>
              {isRegister ? 'Already have a garden here?' : 'New to Verdant?'}
            </Text>
            <Pressable onPress={switchMode}>
              <Text style={styles.switchAction}>
                {isRegister ? 'Sign in' : 'Create an account'}
              </Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.footnote}>A calmer kind of plant care · Stored offline on your device</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FieldLabel({ label, error }: { label: string; error?: string }) {
  return (
    <View style={styles.labelRow}>
      <Text style={styles.label}>{label}</Text>
      {error ? <Text style={styles.err}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.bg },
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.xl, paddingTop: 56, paddingBottom: Spacing.xxl },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: Spacing.xl },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: { fontSize: 22, fontWeight: '700', color: Colors.text, letterSpacing: -0.5 },
  heroCard: { marginBottom: Spacing.lg },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2, color: Colors.primaryMid },
  title: { fontSize: 28, fontWeight: '700', color: Colors.text, marginTop: 6 },
  subtitle: { fontSize: 14, color: Colors.textSecondary, marginTop: 6, lineHeight: 20 },
  formCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 6,
  },
  label: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  err: { fontSize: 11, color: Colors.coral },
  input: {
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    height: 46,
    fontSize: 14,
    color: Colors.text,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    height: 46,
  },
  passwordInput: { flex: 1, fontSize: 14, color: Colors.text },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: Radius.pill,
    marginTop: Spacing.xl,
  },
  submitText: { color: Colors.white, fontSize: 15, fontWeight: '700' },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.lg,
  },
  switchPrompt: { fontSize: 13, color: Colors.textSecondary },
  switchAction: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  footnote: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: Spacing.xl,
  },
});
