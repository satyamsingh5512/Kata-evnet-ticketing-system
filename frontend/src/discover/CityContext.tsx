import { createContext, type ReactNode, useContext, useState } from 'react';

export const POPULAR_CITIES = ['Mumbai', 'Delhi-NCR', 'Bengaluru', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata', 'Kochi'];
const DEFAULT_CITY = 'Bengaluru';
const STORAGE_KEY = 'box-office-city';

interface CityContextValue {
  city: string;
  setCity: (city: string) => void;
}

const CityContext = createContext<CityContextValue | null>(null);

function readSavedCity(): string {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved && POPULAR_CITIES.includes(saved) ? saved : DEFAULT_CITY;
}

export function CityProvider({ children }: { children: ReactNode }) {
  const [city, setCityState] = useState(readSavedCity);

  function setCity(nextCity: string) {
    if (!POPULAR_CITIES.includes(nextCity)) return;
    localStorage.setItem(STORAGE_KEY, nextCity);
    setCityState(nextCity);
  }

  return <CityContext.Provider value={{ city, setCity }}>{children}</CityContext.Provider>;
}

export function useCity(): CityContextValue {
  const value = useContext(CityContext);
  if (!value) throw new Error('useCity must be used inside CityProvider');
  return value;
}
