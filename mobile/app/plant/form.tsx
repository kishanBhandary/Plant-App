import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useGardenStore } from '../../src/store/useGardenStore';
import { plantFormSchema, type PlantFormValues } from '../../src/validation/schemas';
import { savePlantPhotoLocally } from '../../src/services/photoStorage';
import { searchPlantGuidesOptional } from '../../src/services/companionApi';
import { PlantAvatar } from '../../src/components/PlantAvatar';
import { Colors, Radius, Spacing } from '../../src/theme/tokens';
import type { HealthStatus } from '../../src/types/domain';

const HEALTH_OPTIONS: HealthStatus[] = ['Thriving', 'Needs attention', 'Recovering'];

export default function PlantFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const plants = useGardenStore((s) => s.plants);
  const categories = useGardenStore((s) => s.categories);
  const preferences = useGardenStore((s) => s.preferences);
  const addPlant = useGardenStore((s) => s.addPlant);
  const editPlant = useGardenStore((s) => s.editPlant);

  const existing = id ? plants.find((p) => p.id === Number(id)) : undefined;
  const [photo, setPhoto] = useState<{
    localUri: string;
    fileName: string;
    mimeType: string;
    sizeBytes?: number | null;
  } | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(existing?.primaryPhotoUri || null);

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<PlantFormValues>({
    resolver: zodResolver(plantFormSchema),
    defaultValues: {
      name: existing?.name || '',
      scientificName: existing?.scientificName || '',
      categoryId: existing?.categoryId || categories[0]?.id || 1,
      wateringFrequencyDays: existing?.wateringFrequencyDays || 7,
      sunlight: existing?.sunlight || '',
      soilType: existing?.soilType || '',
      fertilizingFrequency: existing?.fertilizingFrequency || '',
      plantedAt: existing?.plantedAt ? existing.plantedAt.slice(0, 10) : '',
      healthStatus: existing?.healthStatus || 'Thriving',
      description: existing?.description || '',
      notes: existing?.notes || '',
    },
  });

  useEffect(() => {
    if (existing?.primaryPhotoUri) setPreviewUri(existing.primaryPhotoUri);
  }, [existing]);

  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo library access to attach a plant photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const saved = await savePlantPhotoLocally(asset.uri, asset.mimeType || 'image/jpeg');
    setPhoto(saved);
    setPreviewUri(saved.localUri);
  };

  const handleCompanionLookup = async () => {
    const apiUrl = preferences?.optionalApiUrl;
    const query = getValues('name');
    if (!apiUrl || !query.trim()) {
      Alert.alert(
        'Optional guide',
        'Set a Companion API URL in Settings and enter a plant name to auto-fill care defaults.',
      );
      return;
    }
    try {
      const guides = await searchPlantGuidesOptional(apiUrl, query);
      if (!guides.length) {
        Alert.alert('No match', 'No care guide matched that name.');
        return;
      }
      const g = guides[0];
      setValue('scientificName', g.scientificName);
      setValue('wateringFrequencyDays', g.wateringFrequencyDays);
      setValue('sunlight', g.sunlight);
      setValue('soilType', g.soilType);
      setValue('fertilizingFrequency', g.fertilizingFrequency);
      const matchedCat = categories.find((c) => c.name === g.category);
      if (matchedCat) setValue('categoryId', matchedCat.id);
      Alert.alert('Care guide applied', `Loaded defaults for ${g.commonName}.`);
    } catch {
      Alert.alert('Offline', 'Companion backend unreachable. You can fill fields manually offline.');
    }
  };

  const onSubmit = async (values: PlantFormValues) => {
    const payload = {
      ...values,
      plantedAt: values.plantedAt || null,
      photo,
    };
    if (existing) {
      await editPlant(existing.id, payload);
    } else {
      await addPlant(payload);
    }
    router.back();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.photoRow}>
        <PlantAvatar uri={previewUri} size={76} borderRadius={Radius.lg} />
        <View style={{ flex: 1, gap: 6 }}>
          <Pressable style={styles.photoBtn} onPress={pickPhoto}>
            <Ionicons name="image-outline" size={16} color={Colors.primary} />
            <Text style={styles.photoBtnText}>
              {previewUri ? 'Change local photo' : 'Choose plant photo'}
            </Text>
          </Pressable>
          {preferences?.optionalApiUrl ? (
            <Pressable style={styles.guideBtn} onPress={handleCompanionLookup}>
              <Ionicons name="sparkles-outline" size={14} color={Colors.primaryMid} />
              <Text style={styles.guideBtnText}>Auto-fill from companion guide</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <FieldLabel label="Plant name *" error={errors.name?.message} />
      <Controller
        control={control}
        name="name"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChange}
            placeholder="e.g. Monstera"
          />
        )}
      />

      <FieldLabel label="Scientific name" />
      <Controller
        control={control}
        name="scientificName"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChange}
            placeholder="e.g. Monstera deliciosa"
          />
        )}
      />

      <FieldLabel label="Category" />
      <Controller
        control={control}
        name="categoryId"
        render={({ field: { value, onChange } }) => (
          <View style={styles.chipWrap}>
            {categories.map((cat) => {
              const active = value === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => onChange(cat.id)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat.name}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
      />

      <FieldLabel label="Water every (days) *" error={errors.wateringFrequencyDays?.message} />
      <Controller
        control={control}
        name="wateringFrequencyDays"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={String(value)}
            onChangeText={(txt) => onChange(txt)}
          />
        )}
      />

      <FieldLabel label="Health status" />
      <Controller
        control={control}
        name="healthStatus"
        render={({ field: { value, onChange } }) => (
          <View style={styles.chipWrap}>
            {HEALTH_OPTIONS.map((status) => {
              const active = value === status;
              return (
                <Pressable
                  key={status}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => onChange(status)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{status}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
      />

      <FieldLabel label="Sunlight needs" />
      <Controller
        control={control}
        name="sunlight"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChange}
            placeholder="Bright, indirect"
          />
        )}
      />

      <FieldLabel label="Soil type" />
      <Controller
        control={control}
        name="soilType"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChange}
            placeholder="Well-draining potting mix"
          />
        )}
      />

      <FieldLabel label="Fertilizing frequency" />
      <Controller
        control={control}
        name="fertilizingFrequency"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChange}
            placeholder="Monthly in spring and summer"
          />
        )}
      />

      <FieldLabel label="Planting date (YYYY-MM-DD)" error={errors.plantedAt?.message} />
      <Controller
        control={control}
        name="plantedAt"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChange}
            placeholder="2026-03-15"
          />
        )}
      />

      <FieldLabel label="Description" />
      <Controller
        control={control}
        name="description"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={[styles.input, styles.textArea]}
            multiline
            value={value}
            onChangeText={onChange}
            placeholder="What makes this plant special?"
          />
        )}
      />

      <FieldLabel label="Care notes" />
      <Controller
        control={control}
        name="notes"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={[styles.input, styles.textArea]}
            multiline
            value={value}
            onChangeText={onChange}
            placeholder="Anything you want to remember..."
          />
        )}
      />

      <Pressable
        style={styles.saveBtn}
        onPress={handleSubmit(onSubmit)}
        disabled={isSubmitting}
      >
        <Text style={styles.saveBtnText}>
          {isSubmitting ? 'Saving...' : existing ? 'Save changes' : 'Add to my garden'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

function FieldLabel({ label, error }: { label: string; error?: string }) {
  return (
    <View style={styles.labelRow}>
      <Text style={styles.label}>{label}</Text>
      {error ? <Text style={styles.err}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.md },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
  },
  photoBtnText: { fontSize: 13, fontWeight: '600', color: Colors.primary },
  guideBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  guideBtnText: { fontSize: 12, fontWeight: '600', color: Colors.primaryMid },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 6 },
  label: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  err: { fontSize: 11, color: Colors.coral },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    height: 44,
    fontSize: 14,
    color: Colors.text,
  },
  textArea: { height: 78, paddingTop: 10, textAlignVertical: 'top' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  saveBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: Radius.pill,
    alignItems: 'center',
    marginTop: Spacing.xl,
  },
  saveBtnText: { color: Colors.white, fontSize: 15, fontWeight: '700' },
});
