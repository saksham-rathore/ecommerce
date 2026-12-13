import React from 'react';
import {
  StyleSheet,
  Platform,
  Text as NativeText,
  TextInput as NativeTextInput,
  type TextProps,
  type TextInputProps,
} from 'react-native';

type StyledTextProps = TextProps & { className?: string };
type StyledInputProps = TextInputProps & { className?: string };

function geistFace(className = '', weight?: string | number) {
  const numericWeight = Number(weight || 0);
  if (className.includes('font-black') || numericWeight >= 900) return 'Geist-Black';
  if (className.includes('font-extrabold') || numericWeight >= 800) return 'Geist-ExtraBold';
  if (className.includes('font-bold') || numericWeight >= 700) return 'Geist-Bold';
  if (className.includes('font-semibold') || numericWeight >= 600) return 'Geist-SemiBold';
  if (className.includes('font-medium') || numericWeight >= 500) return 'Geist-Medium';
  return 'Geist-Regular';
}

function siteFace(face: string) {
  if (Platform.OS !== 'web') return face;
  if (face.startsWith('Editorial-')) return face;
  return face === 'Lastik-Regular' || face === 'Geist-Regular'
    ? 'Editorial-Regular'
    : 'Editorial-Medium';
}

export const Text = React.forwardRef<React.ElementRef<typeof NativeText>, StyledTextProps>(
  ({ className, style, ...props }, ref) => {
    const explicit = StyleSheet.flatten(style);
    const fontFamily = siteFace(explicit?.fontFamily || geistFace(className, explicit?.fontWeight));
    return <NativeText ref={ref} {...props} className={className} style={[style, { fontFamily, fontWeight: 'normal' }]} />;
  }
);
Text.displayName = 'AppText';

export const TextInput = React.forwardRef<React.ElementRef<typeof NativeTextInput>, StyledInputProps>(
  ({ className, style, ...props }, ref) => <NativeTextInput ref={ref} {...props} className={className} style={[style, { fontFamily: siteFace('Geist-Regular') }]} />
);
TextInput.displayName = 'AppTextInput';
