import React from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { Song } from '../../models/Song';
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
        currentSong, playing, currentTime, duration, isSeeking, seekValue,
        onToggle, onPrevious, onNext, onSeekStart, onSeekChange,
        onSeekComplete, formatTime
    } = props;

    return (
        <View style={styles.player}>
            {currentSong?.coverUrl ? (
                <Image source={{ uri: currentSong.coverUrl }} style={styles.coverLarge} />
            ) : (
                <View style={styles.coverLargePlaceholder}>
                    <Text style={styles.largeMusicIcon}>♪</Text>
                </View>
            )}

            <Text style={styles.nowPlaying} numberOfLines={1}>
                {currentSong?.title || 'Geen nummer geselecteerd'}
            </Text>
            <Text style={styles.artist}>
                {currentSong?.artist || 'Selecteer een nummer'}
            </Text>

            <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={Math.max(duration || 1, 1)}
                value={isSeeking ? seekValue : currentTime}
                minimumTrackTintColor="#ffffff"
                maximumTrackTintColor="#555555"
                thumbTintColor="#ffffff"
                onSlidingStart={onSeekStart}
                onValueChange={onSeekChange}
                onSlidingComplete={onSeekComplete}
            />

            <View style={styles.timeContainer}>
                <Text style={styles.time}>{formatTime(isSeeking ? seekValue : currentTime)}</Text>
                <Text style={styles.time}>{formatTime(duration)}</Text>
            </View>

            <View style={styles.controls}>
                <TouchableOpacity onPress={onPrevious}>
                    <Text style={styles.control}>⏮</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.playButton} onPress={onToggle}>
                    <Text style={styles.playButtonText}>{playing ? 'Ⅱ' : '▶'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={onNext}>
                    <Text style={styles.control}>⏭</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}
