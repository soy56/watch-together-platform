import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { UserCircle, Camera, Save, ArrowLeft, Mail, User as UserIcon, Image as ImageIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../utils/supabase';
import Button from '../components/Button';
import Input from '../components/Input';

export function ProfilePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState({
    username: '',
    display_name: '',
    bio: '',
    avatar_url: ''
  });

  useEffect(() => {
    if (!user) {
      navigate('/signin');
      return;
    }

    const fetchProfile = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (data && !error) {
        setProfile(data);
      } else if (error) {
        console.error('Error fetching profile:', error);
      }
    };

    fetchProfile();
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: profile.display_name,
          bio: profile.bio,
          avatar_url: profile.avatar_url,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (error) throw error;

      toast.success('Profile updated successfully!');
      setTimeout(() => navigate('/'), 1500);
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const generateRandomAvatar = () => {
    const randomSeed = Math.random().toString(36).substring(7);
    const newAvatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${randomSeed}`;
    setProfile(prev => ({ ...prev, avatar_url: newAvatarUrl }));
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-bg-dark text-[color:var(--text-main)] flex items-center justify-center p-6 font-outfit">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl"
      >
        <Link 
          to="/" 
          className="inline-flex items-center gap-2 text-[color:var(--text-muted)] hover:text-[color:var(--text-main)] transition-colors mb-6"
        >
          <ArrowLeft size={20} />
          <span>Back to Home</span>
        </Link>

        <div className="bg-bg-card border border-[color:var(--border)] rounded-3xl p-8 shadow-2xl">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary via-accent to-secondary">
              Your Profile
            </h1>
            <p className="text-[color:var(--text-muted)]">Customize your watch party experience</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex flex-col items-center gap-4 mb-8">
              <div className="relative group">
                <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-primary/30 shadow-xl shadow-primary/20 transition-transform group-hover:scale-105">
                  <img
                    src={profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={generateRandomAvatar}
                  className="absolute bottom-2 right-2 p-2 bg-primary rounded-full text-white shadow-lg hover:bg-primary/90 transition-colors"
                  title="Generate random avatar"
                >
                  <Camera size={18} />
                </button>
              </div>
              <p className="text-xs text-[color:var(--text-muted)] text-center max-w-sm">
                Click the camera icon to generate a new random avatar
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 flex items-center gap-2">
                  <Mail size={16} className="text-primary" />
                  Email (cannot be changed)
                </label>
                <Input
                  value={user.email}
                  disabled
                  className="bg-white/5 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 flex items-center gap-2">
                  <UserIcon size={16} className="text-primary" />
                  Username (cannot be changed)
                </label>
                <Input
                  value={profile.username}
                  disabled
                  className="bg-white/5 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 flex items-center gap-2">
                  <UserCircle size={16} className="text-accent" />
                  Display Name
                </label>
                <Input
                  value={profile.display_name}
                  onChange={(e) => setProfile(prev => ({ ...prev, display_name: e.target.value }))}
                  placeholder="How you appear in watch parties"
                  maxLength={50}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 flex items-center gap-2">
                  <ImageIcon size={16} className="text-secondary" />
                  Avatar URL (optional)
                </label>
                <Input
                  value={profile.avatar_url}
                  onChange={(e) => setProfile(prev => ({ ...prev, avatar_url: e.target.value }))}
                  placeholder="https://example.com/avatar.png"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Bio (optional)
                </label>
                <textarea
                  value={profile.bio || ''}
                  onChange={(e) => setProfile(prev => ({ ...prev, bio: e.target.value }))}
                  placeholder="Tell others about yourself..."
                  maxLength={200}
                  rows={3}
                  className="w-full bg-black/20 border border-[color:var(--border)] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-gray-500 text-[color:var(--text-main)] resize-none"
                />
                <p className="text-xs text-[color:var(--text-muted)] mt-1 text-right">
                  {(profile.bio || '').length}/200
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="submit"
                isLoading={loading}
                className="flex-1 h-12"
                disabled={loading}
              >
                <Save size={18} />
                Save Changes
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate('/')}
                className="h-12 px-6"
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
