// Të gjitha thirrjet drejt Supabase për kategoritë dhe shërbimet e sallonit.
import { supabase } from '../lib/supabase';

export type Kategoria = {
  id: number;
  name: string;
};

export type Sherbimi = {
  id: number;
  category_id: number;
  name: string;
  duration_min: number;
  price: number;
};

export async function merrKategorite(): Promise<Kategoria[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name')
    .order('sort_order');

  if (error) throw error;
  return data;
}

export async function merrSherbimet(): Promise<Sherbimi[]> {
  const { data, error } = await supabase
    .from('services')
    .select('id, category_id, name, duration_min, price')
    .order('category_id')
    .order('sort_order');

  if (error) throw error;
  return data;
}
