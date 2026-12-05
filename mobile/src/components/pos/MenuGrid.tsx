import React from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { MenuItem } from '@/src/lib/types';

interface Props {
  items: MenuItem[];
  cartQtyMap: Map<string, number>;
  onAdd: (item: MenuItem) => void;
}

const TAG_COLOR: Record<string, string> = {
  veg:    '#16a34a',
  nonveg: '#dc2626',
  vegan:  '#7c3aed',
};

export function MenuGrid({ items, cartQtyMap, onAdd }: Props) {
  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      numColumns={2}
      contentContainerStyle={styles.container}
      columnWrapperStyle={styles.row}
      renderItem={({ item }) => {
        const qty = cartQtyMap.get(item.id) ?? 0;
        const unavailable = !item.isAvailable;
        return (
          <TouchableOpacity
            activeOpacity={unavailable ? 1 : 0.75}
            onPress={() => !unavailable && onAdd(item)}
            style={[styles.card, unavailable && styles.cardUnavailable]}
          >
            {/* Veg/nonveg dot */}
            <View style={[styles.tagDot, { backgroundColor: TAG_COLOR[item.tag] ?? '#6b7280' }]} />
            <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
            <View style={styles.footer}>
              <Text style={styles.price}>₹{parseFloat(item.price).toFixed(0)}</Text>
              {qty > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{qty}</Text>
                </View>
              )}
            </View>
            {unavailable && (
              <View style={styles.unavailableOverlay}>
                <Text style={styles.unavailableText}>Unavailable</Text>
              </View>
            )}
          </TouchableOpacity>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: { padding: 10 },
  row:       { gap: 10, marginBottom: 10, justifyContent: 'flex-start' },
  card: {
    flex: 1,
    minHeight: 96,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 12,
    position: 'relative',
    overflow: 'hidden',
  },
  cardUnavailable: { opacity: 0.6 },
  tagDot: {
    width: 8, height: 8, borderRadius: 4, marginBottom: 6,
  },
  name: { fontSize: 14, fontWeight: '600', color: '#111827', flex: 1 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  price: { fontSize: 15, fontWeight: '700', color: '#374151' },
  badge: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: '#2563eb',
    alignItems: 'center', justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  unavailableOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center', justifyContent: 'center',
  },
  unavailableText: { fontSize: 11, color: '#6b7280', fontWeight: '600' },
});
