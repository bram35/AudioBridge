
import React, { useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    Button,
    StyleSheet,
    ScrollView
} from 'react-native';

interface ReceivedMessage {
    id: string;
    content: string;
    timestamp: number;
}

const PC_IP = '192.168.81.219';
const PORT = 3001;

export default function App() {
    const [connected, setConnected] = useState(false);
    const [messages, setMessages] = useState<ReceivedMessage[]>([]);
    const socket = useRef<WebSocket | null>(null);

    useEffect(() => {
        const ws = new WebSocket(`ws://${PC_IP}:${PORT}`);

        socket.current = ws;

        ws.onopen = () => {
            setConnected(true);
        };

        ws.onclose = () => {
            setConnected(false);
        };

        ws.onerror = () => {
            setConnected(false);
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);

                if (data.type === 'text') {
                    setMessages(previous => [
                        {
                            id: `${data.timestamp}-${Math.random()}`,
                            content: data.content,
                            timestamp: data.timestamp
                        },
                        ...previous
                    ]);
                }
            } catch (error) {
                console.error('Ongeldig bericht:', error);
            }
        };

        return () => {
            ws.close();
            socket.current = null;
        };
    }, []);

    return (
        <View style={styles.container}>
            <Text style={styles.title}>TextBridge</Text>

            <Text style={styles.status}>
                {connected
                    ? '● Verbonden met pc'
                    : '○ Niet verbonden'}
            </Text>

            <Text style={styles.heading}>Ontvangen berichten</Text>

            <ScrollView style={styles.messages}>
                {messages.map(message => (
                    <View key={message.id} style={styles.message}>
                        <Text style={styles.messageText}>
                            {message.content}
                        </Text>

                        <Text style={styles.time}>
                            {new Date(message.timestamp).toLocaleTimeString()}
                        </Text>
                    </View>
                ))}

                {messages.length === 0 && (
                    <Text style={styles.empty}>
                        Nog geen berichten ontvangen.
                    </Text>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#181818',
        padding: 25,
        paddingTop: 65
    },
    title: {
        color: 'white',
        fontSize: 28,
        fontWeight: 'bold'
    },
    status: {
        color: '#75d695',
        marginTop: 12,
        marginBottom: 35
    },
    heading: {
        color: 'white',
        fontSize: 18,
        marginBottom: 15
    },
    messages: {
        flex: 1
    },
    message: {
        backgroundColor: '#292929',
        padding: 15,
        borderRadius: 10,
        marginBottom: 12
    },
    messageText: {
        color: 'white',
        fontSize: 16
    },
    time: {
        color: '#999',
        fontSize: 12,
        marginTop: 10
    },
    empty: {
        color: '#888'
    }
});
