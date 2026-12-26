import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import { CalculatorDetailScreen } from '../screens/CalculatorDetailScreen';
import { CalculatorsListScreen } from '../screens/CalculatorsListScreen';
import { ScaleDetailScreen } from '../screens/ScaleDetailScreen';
import { ScalesListScreen } from '../screens/ScalesListScreen';
import { RootTabs } from './RootTabs';

export type MainStackParamList = {
  Tabs: undefined;
  CalculatorsList: undefined;
  CalculatorDetail: { slug: string; title?: string };
  ScalesList: undefined;
  ScaleDetail: { slug: string; title?: string };
};

const Stack = createNativeStackNavigator<MainStackParamList>();

export function MainStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={RootTabs} />
      <Stack.Screen name="CalculatorsList" component={CalculatorsListScreen} />
      <Stack.Screen name="CalculatorDetail" component={CalculatorDetailScreen} />
      <Stack.Screen name="ScalesList" component={ScalesListScreen} />
      <Stack.Screen name="ScaleDetail" component={ScaleDetailScreen} />
    </Stack.Navigator>
  );
}
