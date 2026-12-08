import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

function getGreetingByPht(now: Date = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-PH', {
      timeZone: 'Asia/Manila',
      hour: 'numeric',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .find((part) => part.type === 'hour')?.value,
  );

  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export interface HomeHeaderProps {
  profileName?: string | null;
  now?: Date;
}

export function HomeHeader({ profileName, now }: HomeHeaderProps) {
  const greeting = getGreetingByPht(now);
  const trimmedName = profileName?.trim();

  return (
    <View style={styles.container}>
      <Text style={styles.greeting}>{greeting},</Text>
      {trimmedName ? (
        <Text style={styles.name} numberOfLines={1}>
          {trimmedName}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 4,
  },
  greeting: {
    fontSize: 16,
    lineHeight: 22,
    color: '#5A6B66',
  },
  name: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: '#111816',
    marginTop: 2,
  },
});