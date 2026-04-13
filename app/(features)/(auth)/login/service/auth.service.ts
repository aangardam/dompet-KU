import { supabase } from "@/shared/lib/supabase-client";

// export const login = async (email: string, password: string) => {
//     const { data, error } = await supabase.auth.signInWithPassword({
//         email,
//         password,
//     });
//     if (error) {
//         throw error;
//     }
//     return data;
// };

export const login = async (email: string, password: string) => {
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
    });

    if (authError) throw authError;

    const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', authData.user.id)
        .single();

    if (profileError) throw profileError;

    return {
        ...authData,
        role: profileData.role
    };
};

export const register = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
    });
    if (error) {
        throw error;
    }
    return data;
};