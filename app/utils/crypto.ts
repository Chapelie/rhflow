import * as Crypto from 'expo-crypto';

// Types pour les APIs de chiffrement
interface CryptoKey { }
interface CryptoDigestAlgorithm { }

import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Clé de chiffrement (en production, utiliser une clé générée dynamiquement)
// NOTE: Avec SecureStore, le chiffrement est géré par l'OS

export class SecureStorage {

  static async hashPassword(password: string): Promise<string> {
    try {
      const hashed = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        password
      );
      return hashed;
    } catch (error) {
      console.error('Erreur lors du hashage:', error);
      throw new Error('Échec du hashage du mot de passe');
    }
  }

  static generateSecureToken(length: number = 32): string {
    const bytes = Crypto.getRandomBytes(length);
    return Array.from(bytes)
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  static async storeSecureData(key: string, data: any): Promise<void> {
    try {
      const jsonData = JSON.stringify(data);

      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && window.localStorage) {
          localStorage.setItem(`secure_${key}`, jsonData);
        }
      } else {
        await SecureStore.setItemAsync(key, jsonData);
      }
    } catch (error) {
      console.error('Erreur lors du stockage sécurisé:', error);
      throw new Error('Échec du stockage des données sensibles');
    }
  }

  static async retrieveSecureData(key: string): Promise<any> {
    try {
      let result: string | null = null;

      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && window.localStorage) {
          result = localStorage.getItem(`secure_${key}`);
        }
      } else {
        result = await SecureStore.getItemAsync(key);
      }

      if (!result) {
        return null;
      }

      return JSON.parse(result);
    } catch (error) {
      console.error('Erreur lors de la récupération sécurisée:', error);
      throw new Error('Échec de la récupération des données sensibles');
    }
  }

  static async removeSecureData(key: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && window.localStorage) {
          localStorage.removeItem(`secure_${key}`);
        }
      } else {
        await SecureStore.deleteItemAsync(key);
      }
    } catch (error) {
      console.error('Erreur lors de la suppression sécurisée:', error);
      throw new Error('Échec de la suppression des données sensibles');
    }
  }
}

// Utilitaires pour la gestion des tokens
export class TokenManager {
  private static readonly TOKEN_KEY = 'auth_token';
  private static readonly REFRESH_TOKEN_KEY = 'refresh_token';

  static async storeTokens(accessToken: string, refreshToken?: string): Promise<void> {
    await SecureStorage.storeSecureData(this.TOKEN_KEY, { accessToken, refreshToken });
  }

  static async getTokens(): Promise<{ accessToken: string; refreshToken?: string } | null> {
    return await SecureStorage.retrieveSecureData(this.TOKEN_KEY);
  }

  static async clearTokens(): Promise<void> {
    await SecureStorage.removeSecureData(this.TOKEN_KEY);
  }

  static async isTokenExpired(token: string): Promise<boolean> {
    try {
      // Décoder le JWT pour vérifier l'expiration (sans vérification de signature côté client)
      const payload = JSON.parse(atob(token.split('.')[1]));
      const currentTime = Math.floor(Date.now() / 1000);
      return payload.exp < currentTime;
    } catch (error) {
      console.error('Erreur lors de la vérification du token:', error);
      return true; // Considérer comme expiré en cas d'erreur
    }
  }
}
