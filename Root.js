import React, { useMemo } from 'react';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { useLive } from '../context/LiveContext';
import { useTheme } from '../context/ThemeContext';
import ChatRoom from '../screens/ChatRoom';
import Composer from '../screens/Composer';
import Dev from '../screens/Dev';
import EditProfile from '../screens/EditProfile';
import Login from '../screens/Login';
import Maintenance from '../screens/Maintenance';
import MediaView from '../screens/MediaView';
import Notifs from '../screens/Notifs';
import Register from '../screens/Register';
import Search from '../screens/Search';
import SettingsPage, { SettingsHome } from '../screens/Settings';
import StatusViewer from '../screens/StatusViewer';
import Stickers from '../screens/Stickers';
import UserProfile from '../screens/UserProfile';
import MainTabs from './MainTabs';

const Stack = createNativeStackNavigator();

export default function Root() {
  const { session, isDev } = useAuth();
  const { c, isDark, anim } = useTheme();
  const { cfg } = useLive();
  const maint = cfg.maintenance === 'on' && !isDev;

  const theme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, primary: c.accent, background: c.bg, card: c.surface, text: c.text, border: c.border, notification: c.dot },
    };
  }, [c, isDark]);

  const base = { headerShown: false, animation: anim ? 'slide_from_right' : 'none', contentStyle: { backgroundColor: c.bg } };
  const fade = { animation: anim ? 'fade' : 'none' };
  const up = { animation: anim ? 'slide_from_bottom' : 'none' };

  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator screenOptions={base}>
        {!session ? (
          <>
            <Stack.Screen name="Login" component={Login} />
            <Stack.Screen name="Register" component={Register} />
          </>
        ) : maint ? (
          <Stack.Screen name="Maintenance" component={Maintenance} />
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen name="ChatRoom" component={ChatRoom} />
            <Stack.Screen name="UserProfile" component={UserProfile} />
            <Stack.Screen name="Search" component={Search} />
            <Stack.Screen name="Notifs" component={Notifs} />
            <Stack.Screen name="EditProfile" component={EditProfile} />
            <Stack.Screen name="SettingsHome" component={SettingsHome} />
            <Stack.Screen name="SettingsPage" component={SettingsPage} />
            <Stack.Screen name="Stickers" component={Stickers} />
            <Stack.Screen name="Dev" component={Dev} />
            <Stack.Screen name="Composer" component={Composer} options={up} />
            <Stack.Screen name="StatusViewer" component={StatusViewer} options={fade} />
            <Stack.Screen name="MediaView" component={MediaView} options={fade} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
