import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import T from './T';

export default function Field({ label, value, onChangeText, secure, multiline, err, style, ...rest }) {
  const { c, r, bw, comic, fs } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ marginBottom: 12 }, style]}>
      {label ? <T s={13} w="600" c={c.sub} style={{ marginBottom: 6 }}>{label}</T> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secure}
        multiline={multiline}
        placeholderTextColor={c.sub}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={{
          minHeight: multiline ? 96 : 50, borderRadius: r, borderWidth: focus || comic ? 2 : bw,
          borderColor: err ? c.danger : focus ? c.accent : c.border, backgroundColor: c.surface,
          paddingHorizontal: 14, paddingVertical: multiline ? 12 : 0, color: c.text, fontSize: fs(15),
          textAlignVertical: multiline ? 'top' : 'center',
        }}
        {...rest}
      />
      {err ? <T s={12} c={c.danger} style={{ marginTop: 4 }}>{err}</T> : null}
    </View>
  );
}
