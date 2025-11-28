import { io, Socket } from 'socket.io-client';

const SERVER_URL = 'http://localhost:3003';

class MultiplayerService {
    public socket: Socket | null = null;
    public isHost: boolean = false;
    public roomId: string | null = null;

    connect() {
        if (!this.socket) {
            this.socket = io(SERVER_URL);

            this.socket.on('connect', () => {
                console.log('Connected to multiplayer server');
            });

            this.socket.on('disconnect', () => {
                console.log('Disconnected from server');
            });
        }
        return this.socket;
    }

    createRoom(callback: (roomId: string) => void) {
        if (!this.socket) this.connect();
        this.socket?.emit('create_room');
        this.socket?.once('room_created', (id: string) => {
            this.roomId = id;
            this.isHost = true;
            callback(id);
        });
    }

    joinRoom(roomId: string, callback: (success: boolean, error?: string) => void) {
        if (!this.socket) this.connect();
        this.socket?.emit('join_room', roomId);

        // Listen for successful join
        this.socket?.once('join_success', (data: { roomId: string, isHost: boolean }) => {
            this.roomId = data.roomId;
            this.isHost = data.isHost;
            callback(true);
        });

        // Listen for join error
        this.socket?.once('join_error', (error: string) => {
            callback(false, error);
        });
    }

    startGame(roomId: string) {
        if (this.socket && this.isHost) {
            this.socket.emit('start_game', roomId);
        }
    }

    onGameStart(callback: (data: { roomId: string }) => void) {
        if (this.socket) {
            this.socket.on('game_start', callback);
        }
    }

    onSendInitialState(callback: (data: { roomId: string }) => void) {
        if (this.socket) {
            this.socket.on('send_initial_state', callback);
        }
    }

    onPlayerJoined(callback: (playerId: string) => void) {
        if (this.socket) {
            this.socket.on('player_joined', callback);
        }
    }

    sendInput(input: any) {
        if (this.socket && this.roomId) {
            this.socket.emit('input', { roomId: this.roomId, input });
        }
    }

    sendGameState(state: any) {
        if (this.socket && this.roomId && this.isHost) {
            this.socket.emit('game_state', { roomId: this.roomId, state: state });
        }
    }

    requestRematch(roomId: string) {
        if (this.socket) {
            this.socket.emit('request_rematch', roomId);
        }
    }

    onRematch(callback: () => void) {
        if (this.socket) {
            this.socket.on('rematch_start', callback);
        }
    }

    requestRoomList() {
        if (this.socket) {
            this.socket.emit('request_room_list');
        }
    }

    onRoomListUpdate(callback: (rooms: any[]) => void) {
        if (this.socket) {
            this.socket.on('room_list_update', callback);
        }
    }

    offRoomListUpdate() {
        if (this.socket) {
            this.socket.off('room_list_update');
        }
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
            this.roomId = null;
            this.isHost = false;
        }
    }
}

export const multiplayerService = new MultiplayerService();
