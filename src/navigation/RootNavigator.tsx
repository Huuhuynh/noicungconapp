import { StyleSheet, Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeScreen } from '../screens/HomeScreen';
import { LessonCompleteScreen } from '../screens/LessonCompleteScreen';
import { LessonIntroScreen } from '../screens/LessonIntroScreen';
import { LessonStepScreen } from '../screens/LessonStepScreen';
import { LibraryScreen } from '../screens/LibraryScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { SplashScreen } from '../screens/SplashScreen';
import { colors } from '../theme/colors';
import type { MainTabParamList, RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function HomeTabIcon({ focused }: { focused: boolean }) {
  return <Text style={[styles.tabIcon, focused && styles.tabIconFocused]}>🏠</Text>;
}

function LibraryTabIcon({ focused }: { focused: boolean }) {
  return <Text style={[styles.tabIcon, focused && styles.tabIconFocused]}>🖼️</Text>;
}

function ProfileTabIcon({ focused }: { focused: boolean }) {
  return <Text style={[styles.tabIcon, focused && styles.tabIconFocused]}>👤</Text>;
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: {
          borderTopColor: colors.border,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}>
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: 'Trang chủ',
          tabBarIcon: HomeTabIcon,
        }}
      />
      <Tab.Screen
        name="Library"
        component={LibraryScreen}
        options={{
          title: 'Thư viện',
          tabBarIcon: LibraryTabIcon,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Cá nhân',
          tabBarIcon: ProfileTabIcon,
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabIcon: {
    fontSize: 18,
    opacity: 0.45,
  },
  tabIconFocused: {
    opacity: 1,
  },
});

export function RootNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="Main" component={MainTabs} />
      <Stack.Screen
        name="LessonIntro"
        component={LessonIntroScreen}
        options={{ headerShown: true, title: 'Bài học' }}
      />
      <Stack.Screen
        name="LessonStep"
        component={LessonStepScreen}
        options={{ headerShown: true, title: 'Đang học' }}
      />
      <Stack.Screen
        name="LessonComplete"
        component={LessonCompleteScreen}
        options={{ headerShown: true, title: 'Hoàn thành' }}
      />
    </Stack.Navigator>
  );
}