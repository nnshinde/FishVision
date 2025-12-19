
'use client';

import { useState, useEffect } from 'react';
import type { ScanResult } from './types';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, serverTimestamp, query, orderBy, limit } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

const LATEST_SCAN_KEY = 'fishvision_latest_scan_session';
const SETTINGS_KEY = 'fishvision_settings';

// --- Local Session State for Latest Scan ---

/**
 * Gets the most recent scan result from sessionStorage.
 * This is used to pass data between the scan page and the results page.
 * It is NOT for long-term storage.
 */
export function getLatestScan(): ScanResult | null {
  if (typeof window === 'undefined') return null;
  const item = window.sessionStorage.getItem(LATEST_SCAN_KEY);
  try {
    return item ? JSON.parse(item) : null;
  } catch (error) {
    console.error("Failed to parse latest scan from sessionStorage", error);
    return null;
  }
}

/**
 * Sets the most recent scan result in sessionStorage.
 */
export function setLatestScan(result: ScanResult | null) {
  if (typeof window === 'undefined') return;
  if (result) {
    window.sessionStorage.setItem(LATEST_SCAN_KEY, JSON.stringify(result));
  } else {
    window.sessionStorage.removeItem(LATEST_SCAN_KEY);
  }
}


// --- Firestore-based History Hooks ---

/**
 * A hook to get the user's scan history from Firestore.
 * @returns An object with the history data, loading state, and error.
 */
export function useHistory() {
  const { user } = useUser();
  const firestore = useFirestore();

  const historyCollectionRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(
        collection(firestore, 'users', user.uid, 'scanHistory'),
        orderBy('timestamp', 'desc'),
        limit(10)
    );
  }, [user, firestore]);
  
  return useCollection<ScanResult>(historyCollectionRef);
}


/**
 * Saves or updates a scan result in the current user's Firestore history.
 * This is a non-blocking "fire-and-forget" operation.
 * @param result The scan result to save.
 */
export async function saveScanToHistory(userId: string, firestore: any, result: ScanResult) {
  if (!userId || !firestore || !result) return;

  const docRef = doc(firestore, 'users', userId, 'scanHistory', result.id);
  const dataToSave = {
    ...result,
    timestamp: serverTimestamp() // Use server timestamp for consistency
  };
  
  setDoc(docRef, dataToSave, { merge: true }).catch(err => {
     errorEmitter.emit(
      'permission-error',
      new FirestorePermissionError({
        path: docRef.path,
        operation: 'write',
        requestResourceData: dataToSave,
      })
    );
    console.error("Failed to save scan to history:", err);
  });
}

/**
 * Deletes a scan result from the user's history.
 * @param userId The user's ID.
 * @param firestore The Firestore instance.
 * @param scanId The ID of the scan to delete.
 */
export async function deleteScanFromHistory(userId: string, firestore: any, scanId: string) {
    if (!userId || !firestore || !scanId) return;

    const docRef = doc(firestore, 'users', userId, 'scanHistory', scanId);
    
    deleteDoc(docRef).catch(err => {
        errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
            path: docRef.path,
            operation: 'delete',
        })
        );
        console.error("Failed to delete scan from history:", err);
    });
}


// --- Local Settings Management ---

export interface AppSettings {
  localOnly: boolean;
}

const defaultSettings: AppSettings = {
  localOnly: false,
}

export function getAppSettings(): AppSettings {
  if (typeof window === 'undefined') return defaultSettings;
  const item = window.localStorage.getItem(SETTINGS_KEY);
  try {
    const storedSettings = item ? JSON.parse(item) : {};
    return { ...defaultSettings, ...storedSettings };
  } catch (error) {
    console.error("Failed to parse settings from localStorage", error);
    return defaultSettings;
  }
}

export function setAppSettings(settings: Partial<AppSettings>) {
  if (typeof window === 'undefined') return;
  const currentSettings = getAppSettings();
  const newSettings = { ...currentSettings, ...settings };
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
}
