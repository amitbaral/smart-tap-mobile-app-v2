import React, { useState } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  Image, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView,
  ActivityIndicator
} from 'react-native';
import { GlassCard } from '@/components/ui/glass-card';
import { ScreenBackground } from '@/components/ui/screen-background';
import { friendlyAuthError } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { LinearGradient } from 'expo-linear-gradient';
import { Mail, Lock, ChevronRight } from 'lucide-react-native';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function handleAuth() {
    if (!email || !password) {
      setErrorMsg('Enter your email and password.');
      return;
    }

    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setErrorMsg(friendlyAuthError(error.message));
    }
    setLoading(false);
  }

  async function handleForgotPassword() {
    if (!email) {
      setErrorMsg('Enter your email address first, then tap "Forgot password?".');
      return;
    }

    setErrorMsg(null);
    setInfoMsg(null);
    setResetLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: 'https://app.smarttap.au/reset-password',
    });

    if (error) {
      setErrorMsg(friendlyAuthError(error.message));
    } else {
      setInfoMsg('Check your inbox — a password reset link is on its way.');
    }
    setResetLoading(false);
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScreenBackground />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Image 
            source={require('@/assets/branding/logo_light.png')} 
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.subtitle}>Smart Tap · Digital Business Card</Text>
        </View>

        <GlassCard
          style={styles.form}
          glassEffectStyle="regular"
          fallbackColor="rgba(20,20,24,0.85)"
          fallbackBorderColor="#242428"
        >
          <Text style={styles.label}>Welcome Back</Text>
          <Text style={styles.description}>
            Sign in to manage and write your SmartTap NFC tags.
          </Text>

          <GlassCard
            style={styles.inputContainer}
            glassEffectStyle="clear"
            fallbackColor="#1A1A1A"
            fallbackBorderColor="#333"
          >
            <Mail size={20} color="#8a8a8f" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Email Address"
              placeholderTextColor="#8a8a8f"
              value={email}
              onChangeText={(t) => { setEmail(t); if (errorMsg) setErrorMsg(null); }}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </GlassCard>

          <GlassCard
            style={styles.inputContainer}
            glassEffectStyle="clear"
            fallbackColor="#1A1A1A"
            fallbackBorderColor="#333"
          >
            <Lock size={20} color="#8a8a8f" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#8a8a8f"
              value={password}
              onChangeText={(t) => { setPassword(t); if (errorMsg) setErrorMsg(null); }}
              secureTextEntry
            />
          </GlassCard>

          {errorMsg && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}

          {infoMsg && (
            <View style={styles.infoBanner}>
              <Text style={styles.infoText}>{infoMsg}</Text>
            </View>
          )}

          <TouchableOpacity
            onPress={handleForgotPassword}
            disabled={resetLoading}
            activeOpacity={0.7}
            style={styles.forgotButton}
          >
            <Text style={styles.forgotText}>
              {resetLoading ? 'Sending reset link…' : 'Forgot password?'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.button} 
            onPress={handleAuth}
            disabled={loading}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={['#4A90E2', '#357ABD']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.buttonGradient}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text style={styles.buttonText}>Sign In</Text>
                  <ChevronRight size={20} color="#fff" />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </GlassCard>
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.footerText}>© 2026 SmartTap. All rights reserved.</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F0F',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 80,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 60,
  },
  logo: {
    width: 200,
    height: 60,
  },
  subtitle: {
    color: '#E0E0E0',
    fontSize: 16,
    fontWeight: '300',
    marginTop: 8,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  form: {
    width: '100%',
    padding: 24,
    borderRadius: 24,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  label: {
    color: '#FFF',
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  description: {
    color: '#AAA',
    fontSize: 14,
    marginBottom: 32,
    lineHeight: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderCurve: 'continuous',
    overflow: 'hidden',
    marginBottom: 16,
    paddingHorizontal: 16,
    height: 56,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: '#FFF',
    fontSize: 16,
  },
  errorBanner: {
    backgroundColor: 'rgba(255,59,48,0.12)',
    borderColor: 'rgba(255,59,48,0.4)',
    borderWidth: 1,
    borderRadius: 12,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 2,
  },
  errorText: {
    color: '#FF6961',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  infoBanner: {
    backgroundColor: 'rgba(52,199,89,0.12)',
    borderColor: 'rgba(52,199,89,0.4)',
    borderWidth: 1,
    borderRadius: 12,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 2,
  },
  infoText: {
    color: '#7CE38B',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  forgotButton: {
    alignSelf: 'flex-end',
    marginTop: 10,
  },
  forgotText: {
    color: '#8a8a8f',
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  button: {
    marginTop: 16,
    borderRadius: 14,
    borderCurve: 'continuous',
    overflow: 'hidden',
    shadowColor: '#4A90E2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
    paddingHorizontal: 20,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '600',
    marginRight: 8,
  },
  footer: {
    paddingBottom: 20,
    alignItems: 'center',
  },
  footerText: {
    color: '#444',
    fontSize: 12,
  },
});
