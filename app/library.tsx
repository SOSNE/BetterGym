import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { PressableScale } from '@/components/PressableScale';
import { SearchInput } from '@/components/SearchInput';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useVideoPlayer, VideoView } from 'expo-video';

import { ThemedText } from '@/components/ThemedText';
import { useTheme } from '@/contexts/ThemeContext';
import { displayInstructions, displayName, searchLibraryExercises } from '@/lib/exercises/exerciseLibrary';
import type { LibraryExercise } from '@/types/exercise';
import { BODY_PART_IDS, type BodyPartId } from '@/types/workout';

type LibraryFilter = BodyPartId | 'all';

/** Local demo video for one expanded library exercise (play/pause/replay). */
function ExerciseVideo({ video, id }: { video: number; id: string }) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const player = useVideoPlayer(video);

  const handleToggle = () => {
    if (player.playing) {
      player.pause();
    } else if (player.currentTime >= player.duration) {
      player.replay();
    } else {
      player.play();
    }
  };

  return (
    <View style={styles.videoContainer}>
      <VideoView
        testID={`library-video-${id}`}
        player={player}
        contentFit="contain"
        style={[styles.video, { backgroundColor: colors.secondaryBackground }]}
      />
      <PressableScale
        testID={`library-video-toggle-${id}`}
        accessibilityRole="button"
        onPress={handleToggle}
        style={[styles.videoButton, { backgroundColor: colors.accent }]}>
        <ThemedText style={[styles.videoButtonText, { color: colors.onAccent }]}>
          {t('exerciseLibrary.videoLabel')}
        </ThemedText>
      </PressableScale>
    </View>
  );
}

/** One collapsed/expanded exercise row of the FlatList. */
function LibraryExerciseCard({
  exercise,
  expanded,
  onToggle,
}: {
  exercise: LibraryExercise;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <PressableScale
        testID={`library-exercise-${exercise.id}`}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={onToggle}>
        <ThemedText type="defaultSemiBold">{displayName(exercise, i18n.language)}</ThemedText>
        <ThemedText style={[styles.restLabel, { color: colors.secondaryText }]}>
          {t(`workout.bodyParts.${exercise.bodyPart}`)} · {exercise.defaultRestSeconds}s
        </ThemedText>
      </PressableScale>
      {expanded ? (
        <>
          <View style={styles.instructions}>
            {displayInstructions(exercise, i18n.language).map((step, index) => (
              <ThemedText key={index} style={[styles.description, { color: colors.text }]}>
                {step}
              </ThemedText>
            ))}
          </View>
          {exercise.video !== undefined ? (
            <ExerciseVideo video={exercise.video} id={exercise.id} />
          ) : (
            <Image
              testID={`library-image-${exercise.id}`}
              source={exercise.imageUrls[0]}
              contentFit="contain"
              placeholder={null}
              style={[styles.video, { backgroundColor: colors.secondaryBackground }]}
            />
          )}
        </>
      ) : null}
    </View>
  );
}

export default function LibraryScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterMenuVisible, setFilterMenuVisible] = useState(false);

  // Same layout as the "Dodaj ćwiczenie" picker: flat card list filtered by a
  // hamburger drawer, no per-body-part section headers.
  const exercises = searchLibraryExercises(query, filter === 'all' ? undefined : filter);

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <FlatList
        contentContainerStyle={styles.scrollContent}
        data={exercises}
        keyExtractor={(exercise) => exercise.id}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <ThemedText type="title">{t('exerciseLibrary.title')}</ThemedText>
            <ThemedText style={{ color: colors.secondaryText }}>
              {t('exerciseLibrary.subtitle')}
            </ThemedText>

            <View style={styles.inlineRow}>
              <SearchInput
                testID="library-search-input"
                value={query}
                onChangeText={setQuery}
                placeholder={t('exerciseLibrary.searchPlaceholder')}
                compact
                style={styles.flexibleInput}
              />
              {/* Hamburger opens the body-part filter drawer. */}
              <PressableScale
                testID="library-filter-menu"
                accessibilityRole="button"
                accessibilityLabel={t('workout.filterMenuLabel')}
                onPress={() => setFilterMenuVisible(true)}
                style={[
                  styles.iconButton,
                  styles.squareButton,
                  { backgroundColor: colors.secondaryBackground, borderColor: colors.border },
                ]}>
                <Ionicons name="menu" size={22} color={colors.text} />
              </PressableScale>
            </View>
          </View>
        }
        renderItem={({ item: exercise }) => (
          <LibraryExerciseCard
            exercise={exercise}
            expanded={expandedId === exercise.id}
            onToggle={() => setExpandedId(expandedId === exercise.id ? null : exercise.id)}
          />
        )}
      />

      {/* Hamburger drawer: body-part filter for the list. */}
      <Modal
        visible={filterMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterMenuVisible(false)}>
        <Pressable style={styles.filterOverlay} onPress={() => setFilterMenuVisible(false)}>
          <View style={[styles.filterSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {(['all', ...BODY_PART_IDS] as const).map((id) => {
              const selected = filter === id;
              return (
                <PressableScale
                  key={id}
                  testID={`library-filter-${id}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setFilter(id);
                    setFilterMenuVisible(false);
                  }}
                  style={[
                    styles.filterRow,
                    {
                      backgroundColor: selected ? colors.accentMuted : 'transparent',
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}>
                  <ThemedText style={[styles.filterRowText, { color: selected ? colors.accent : colors.text }]}>
                    {id === 'all' ? t('exerciseLibrary.filterAll') : t(`workout.bodyParts.${id}`)}
                  </ThemedText>
                  {selected ? <Ionicons name="checkmark" size={20} color={colors.accent} /> : null}
                </PressableScale>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 14,
  },
  headerContent: {
    gap: 14,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  flexibleInput: {
    flex: 1,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  squareButton: {
    borderRadius: 10,
    borderWidth: 1,
  },
  filterOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  filterSheet: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 8,
    gap: 4,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  filterRowText: {
    fontSize: 15,
    fontWeight: '600',
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  restLabel: {
    fontSize: 13,
    marginTop: 2,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  instructions: {
    gap: 6,
  },
  videoContainer: {
    gap: 8,
  },
  video: {
    height: 180,
    borderRadius: 10,
  },
  videoButton: {
    borderRadius: 10,
    minHeight: 44,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
