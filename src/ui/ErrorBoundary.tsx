import { Component, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

/** Catches a crash while drawing a screen and offers a way back, instead of leaving a blank white screen.
 *  Colours are fixed (not themed) because the theme itself may be what failed. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error('Screen crashed', error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: '#E9F0EC' }}>
        <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 20, fontWeight: '700', color: '#14201C', marginBottom: 8 }}>Something went wrong</Text>
        <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 15, color: '#4A5A54', textAlign: 'center', marginBottom: 24 }}>Your data is safe on this phone. Try again, and if it keeps happening, restart the app.</Text>
        <Pressable onPress={() => this.setState({ failed: false })} accessibilityRole="button" accessibilityLabel="Try again"
          style={{ backgroundColor: '#0E5A4B', borderRadius: 14, paddingHorizontal: 28, paddingVertical: 14 }}>
          <Text maxFontSizeMultiplier={1.3} style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>Try again</Text>
        </Pressable>
      </View>
    );
  }
}
