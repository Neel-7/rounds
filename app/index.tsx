import React, { useEffect, useCallback, useRef } from 'react';
import {
  BackHandler,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import { useAudioPlayer } from 'expo-audio';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { back, restore, persist, useStore } from '../src/store';
import { Brand, Feedback, Label, Metrics, Tap, shell } from '../src/ui';
import { Home, Setup, Settings } from '../src/Setup';
import { Board, History, Result } from '../src/Board';
import { SavedGroups } from '../src/SavedGroups';
import { Games } from '../src/Games';
import { Entry } from '../src/Entry';

const screens = {
  home: Home,
  games: Games,
  past: History,
  setup: Setup,
  groups: SavedGroups,
  group: Setup,
  settings: Settings,
  board: Board,
  history: History,
  result: Result,
  score: Entry,
};
export default function Rounds() {
  const [fonts, fontError] = useFonts({
    Medium: require('@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf'),
    Bold: require('@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf'),
    Heavy: require('@expo-google-fonts/inter/800ExtraBold/Inter_800ExtraBold.ttf'),
    Tech: require('@expo-google-fonts/ibm-plex-mono/500Medium/IBMPlexMono_500Medium.ttf'),
    Flap: require('@expo-google-fonts/barlow-condensed/700Bold/BarlowCondensed_700Bold.ttf'),
  });
  const player = useAudioPlayer(require('../assets/click.wav'));
  const last = useRef(0);
  const vibrating = useRef(false);
  const seeking = useRef(false);
  const feedback = useCallback(() => {
    if (Date.now() - last.current < 64) return;
    last.current = Date.now();
    const { settings } = useStore.getState();
    if (settings.haptics && Platform.OS !== 'web' && !vibrating.current) {
      vibrating.current = true;
      Haptics.selectionAsync()
        .catch(() => {})
        .finally(() => {
          vibrating.current = false;
        });
    }
    if (settings.sound && !seeking.current && player.isLoaded) {
      seeking.current = true;
      player
        .seekTo(0)
        .then(() => player.play())
        .catch(() => {})
        .finally(() => {
          seeking.current = false;
        });
    }
  }, [player]);
  const { width: w, height: h } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const framed = w >= 600;
  const width = Math.min(w, framed ? 446 : 600);
  const height = framed ? Math.min(902, h - 48) : h;
  const padding = width < 365 ? 16 : 22;
  const safeTop = framed ? 12 : insets.top;
  const safeBottom = framed ? 8 : insets.bottom;
  // Inset the content only. Absolute panel backdrops need the full screen.
  const safePadding = { paddingTop: safeTop, paddingBottom: safeBottom };
  const screen = useStore((s) => s.screen);
  const ready = useStore((s) => s.ready);
  const error = useStore((s) => s.error);
  const reduced = useStore((s) => s.settings.reduced);
  const reduce = useReducedMotion() || reduced;
  useEffect(() => {
    restore();
    const sub = BackHandler.addEventListener('hardwareBackPress', back);
    return () => sub.remove();
  }, []);
  const Screen = screens[screen];
  return (
    <Feedback.Provider value={feedback}>
      <View
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#333433' }}
      >
        {framed && (
          <Image
            source={require('../assets/grain.png')}
            resizeMode="cover"
            style={[StyleSheet.absoluteFill, { width: '100%', height: '100%', opacity: 0.052 }]}
          />
        )}
        <View
          style={{
            backgroundColor: shell,
            width,
            height,
            borderRadius: framed ? 32 : 0,
            overflow: 'hidden',
            boxShadow: framed
              ? '0 24px 54px #0008, 0 0 0 2px #121212, inset 0 1px 3px #fff, 0 0 0 4px #71716f'
              : undefined,
          }}
        >
          <Image
            source={require('../assets/grain.png')}
            resizeMode="cover"
            style={[StyleSheet.absoluteFill, { width: '100%', height: '100%', opacity: 0.048 }]}
          />
          <Metrics.Provider
            value={{
              width: width - 2 * padding,
              height: height - safeTop - safeBottom,
              safeTop,
              safeBottom,
              reduce,
            }}
          >
            {ready && (fonts || fontError) ? (
              <Animated.View
                key={screen}
                entering={reduce ? undefined : FadeIn.duration(135)}
                style={{ flex: 1, paddingHorizontal: padding, ...safePadding }}
              >
                {error === 'save' && (
                  <Pressable onPress={persist}>
                    <Label size={14} style={{ textAlign: 'center', color: '#8b2103' }}>
                      Changes unsaved · Tap to retry
                    </Label>
                  </Pressable>
                )}
                <Screen />
              </Animated.View>
            ) : (
              <View
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 24,
                  ...safePadding,
                }}
              >
                <Brand />
                {error === 'load' && (
                  <Tap name="Retry" onPress={restore}>
                    <Label>Couldn’t open game · Retry</Label>
                  </Tap>
                )}
              </View>
            )}
          </Metrics.Provider>
        </View>
      </View>
    </Feedback.Provider>
  );
}
