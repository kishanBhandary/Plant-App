import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useGardenStore } from '../../src/store/useGardenStore';
import { Colors, Radius, Spacing } from '../../src/theme/tokens';
import { PlantAvatar } from '../../src/components/PlantAvatar';
import { formatDate } from '../../src/utils/recurrence';

export default function PlantsScreen() {
  const router = useRouter();
  const plants = useGardenStore((s) => s.plants);
  const categories = useGardenStore((s) => s.categories);
  const loadPlants = useGardenStore((s) => s.loadPlants);
  const removePlant = useGardenStore((s) => s.removePlant);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All plants');
  const [sort, setSort] = useState<'name' | 'createdAt'>('name');

  useEffect(() => {
    loadPlants({ search, category: selectedCategory, sort });
  }, [search, selectedCategory, sort, loadPlants]);

  const needDrinkCount = plants.filter(
    (p) => p.nextWateringDate && new Date(p.nextWateringDate) <= new Date(),
  ).length;

  const handleDelete = (id: number, name: string) => {
    Alert.alert('Remove plant', `Remove ${name} from your garden?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => removePlant(id),
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.strip}>
        <Text style={styles.stripText}>
          <Text style={styles.stripBold}>{plants.length}</Text> plants ·{' '}
          <Text style={styles.stripBold}>{needDrinkCount}</Text> could use a drink
        </Text>
        <Pressable
          style={styles.sortChip}
          onPress={() => setSort((s) => (s === 'name' ? 'createdAt' : 'name'))}
        >
          <Ionicons name="swap-vertical" size={14} color={Colors.primary} />
          <Text style={styles.sortText}>{sort === 'name' ? 'A to Z' : 'Recent'}</Text>
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Find a plant..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <Pressable onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryBar}
        style={styles.categoryScroll}
      >
        {['All plants', ...categories.map((c) => c.name)].map((cat) => {
          const active = selectedCategory === cat;
          return (
            <Pressable
              key={cat}
              style={[styles.catChip, active && styles.catChipActive]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.catChipText, active && styles.catChipTextActive]}>{cat}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <FlatList
        data={plants}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="flower-outline" size={32} color={Colors.primaryMid} />
            <Text style={styles.emptyTitle}>
              {search || selectedCategory !== 'All plants'
                ? 'No plants found.'
                : 'Your garden starts here.'}
            </Text>
            <Text style={styles.emptySub}>
              {search || selectedCategory !== 'All plants'
                ? 'Try another name or category.'
                : 'Add your first plant to track watering and care.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => router.push(`/plant/${item.id}`)}
          >
            <PlantAvatar uri={item.primaryPhotoUri} category={item.categoryName} size={64} />
            <View style={styles.cardBody}>
              <View style={styles.cardTop}>
                <Text style={styles.plantName} numberOfLines={1}>
                  {item.name}
                </Text>
                <View
                  style={[
                    styles.healthPill,
                    item.healthStatus === 'Needs attention' && styles.healthWarn,
                    item.healthStatus === 'Recovering' && styles.healthRec,
                  ]}
                >
                  <Text style={styles.healthText}>{item.healthStatus}</Text>
                </View>
              </View>
              <Text style={styles.scientific} numberOfLines={1}>
                {item.scientificName || item.categoryName}
              </Text>
              <Text style={styles.meta}>
                Every {item.wateringFrequencyDays}d · Next {formatDate(item.nextWateringDate)}
              </Text>
            </View>
            <View style={styles.cardActions}>
              <Pressable
                hitSlop={8}
                onPress={() => router.push(`/plant/form?id=${item.id}`)}
              >
                <Ionicons name="pencil-outline" size={18} color={Colors.textSecondary} />
              </Pressable>
              <Pressable hitSlop={8} onPress={() => handleDelete(item.id, item.name)}>
                <Ionicons name="trash-outline" size={18} color={Colors.coral} />
              </Pressable>
            </View>
          </Pressable>
        )}
      />

      <Pressable style={styles.fab} onPress={() => router.push('/plant/form')}>
        <Ionicons name="add" size={24} color={Colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  strip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  stripText: { fontSize: 13, color: Colors.textSecondary },
  stripBold: { fontWeight: '700', color: Colors.text },
  sortChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sortText: { fontSize: 12, fontWeight: '600', color: Colors.primary },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    marginHorizontal: Spacing.lg,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.text },
  categoryScroll: { maxHeight: 48, marginTop: Spacing.sm },
  categoryBar: { paddingHorizontal: Spacing.lg, gap: 8, alignItems: 'center' },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  catChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catChipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  catChipTextActive: { color: Colors.white },
  listContent: { padding: Spacing.lg, paddingBottom: 96, gap: Spacing.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  cardBody: { flex: 1 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  plantName: { fontSize: 16, fontWeight: '700', color: Colors.text, flex: 1 },
  healthPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primarySoft,
  },
  healthWarn: { backgroundColor: Colors.amberSoft },
  healthRec: { backgroundColor: Colors.blueSoft },
  healthText: { fontSize: 10, fontWeight: '700', color: Colors.primary },
  scientific: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  meta: { fontSize: 12, color: Colors.textSecondary, marginTop: 6 },
  cardActions: { gap: 14, alignItems: 'center' },
  emptyWrap: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  emptySub: { fontSize: 13, color: Colors.textMuted, textAlign: 'center' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
});
