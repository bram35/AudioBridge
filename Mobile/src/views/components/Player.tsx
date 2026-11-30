
import React, { useState } from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import Slider from '@react-native-community/slider';
import type { Song } from '../../models/Song';
import styles from '../../styles/styles';

interface Props {
    currentSong: Song | null;
    playing: boolean;
    currentTime: number;
    duration: number;
    isSeeking: boolean;
    seekValue: number;
    onToggle: () => void;
    onPrevious: () => void;
    onNext: () => void;
    onSeekStart: () => void;
    onSeekChange: (value: number) => void;
    onSeekComplete: (value: number) => void;
    formatTime: (seconds: number) => string;
}

export default function Player(props: Props) {
    const {
        currentSong,
        playing,
        currentTime,
        duration,
        isSeeking,
        seekValue,
        onToggle,
        onPrevious,
        onNext,
        onSeekStart,
        onSeekChange,
        onSeekComplete,
        formatTime
    } = props;

    const [expanded, setExpanded] = useState(false);

    const remainingTime = Math.max(0, duration - currentTime);

    const displayedTime = isSeeking ? seekValue : currentTime;

    if (!expanded) {
        return (
            <View style={styles.playerCollapsed}>
                <TouchableOpacity
                    style={styles.collapsedSongInfo}
                    onPress={() => setExpanded(true)}
                    activeOpacity={0.8}
                >
                    {currentSong?.coverUrl ? (
                        <Image
                            source={{ uri: currentSong.coverUrl }}
                            style={styles.collapsedCover}
                        />
                    ) : (
                        <View style={styles.collapsedCoverPlaceholder}>
                            <Text style={styles.collapsedMusicIcon}>♪</Text>
                        </View>
                    )}

                    <View style={styles.collapsedTextContainer}>
                        <Text style={styles.collapsedTitle} numberOfLines={1}>
                            {currentSong?.title || 'Geen nummer geselecteerd'}
                        </Text>
                        <Text style={styles.collapsedArtist} numberOfLines={1}>
                            {currentSong?.artist || 'Selecteer een nummer'}
                        </Text>
                    </View>
                </TouchableOpacity>

                <View style={styles.collapsedControls}>
                    <TouchableOpacity
                        onPress={onPrevious}
                        style={styles.collapsedControlButton}
                    >
                        <Text style={styles.collapsedControl}>⏮</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.collapsedPlayButton}
                        onPress={onToggle}
                    >
                        <Text style={styles.collapsedPlayButtonText}>
                            {playing ? 'Ⅱ' : '▶'}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={onNext}
                        style={styles.collapsedControlButton}
                    >
                        <Text style={styles.collapsedControl}>⏭</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.collapsedTimeContainer}>
                    <Text style={styles.collapsedTime}>
                        -{formatTime(remainingTime)}
                    </Text>

                    <TouchableOpacity
                        onPress={() => setExpanded(true)}
                        style={styles.expandButton}
                    >
                        <Text style={styles.expandButtonText}>⌃</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.player}>
            <View style={styles.playerExpandedHeader}>
                <Text style={styles.playerExpandedLabel}>
                    NU AAN HET AFSPELEN
                </Text>

                <TouchableOpacity
                    onPress={() => setExpanded(false)}
                    style={styles.collapseButton}
                >
                    <Text style={styles.collapseButtonText}>⌄</Text>
                </TouchableOpacity>
            </View>

            {currentSong?.coverUrl ? (
                <Image
                    source={{ uri: currentSong.coverUrl }}
                    style={styles.coverLarge}
                />
            ) : (
                <View style={styles.coverLargePlaceholder}>
                    <Text style={styles.largeMusicIcon}>♪</Text>
                </View>
            )}

            <Text style={styles.nowPlaying} numberOfLines={1}>
                {currentSong?.title || 'Geen nummer geselecteerd'}
            </Text>

            <Text style={styles.artist} numberOfLines={1}>
                {currentSong?.artist || 'Selecteer een nummer'}
            </Text>

            <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={Math.max(duration || 1, 1)}
                value={Math.min(displayedTime, Math.max(duration || 1, 1))}
                minimumTrackTintColor="#ffffff"
                maximumTrackTintColor="#555555"
                thumbTintColor="#ffffff"
                onSlidingStart={onSeekStart}
                onValueChange={onSeekChange}
                onSlidingComplete={onSeekComplete}
            />

            <View style={styles.timeContainer}>
                <Text style={styles.time}>
                    {formatTime(displayedTime)}
                </Text>

                <Text style={styles.time}>
                    -{formatTime(remainingTime)}
                </Text>
            </View>

            <View style={styles.controls}>
                <TouchableOpacity onPress={onPrevious}>
                    <Text style={styles.control}>⏮</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.playButton}
                    onPress={onToggle}
                >
                    <Text style={styles.playButtonText}>
                        {playing ? 'Ⅱ' : '▶'}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={onNext}>
                    <Text style={styles.control}>⏭</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}
