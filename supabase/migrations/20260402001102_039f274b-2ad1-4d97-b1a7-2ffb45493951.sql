
-- Announcements table
CREATE TABLE public.announcements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT,
  author_name TEXT NOT NULL DEFAULT 'Anonyme',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read announcements" ON public.announcements FOR SELECT USING (true);
CREATE POLICY "Public insert announcements" ON public.announcements FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update announcements" ON public.announcements FOR UPDATE USING (true);
CREATE POLICY "Public delete announcements" ON public.announcements FOR DELETE USING (true);

-- Announcement replies
CREATE TABLE public.announcement_replies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  announcement_id UUID NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL DEFAULT 'Anonyme',
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.announcement_replies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read replies" ON public.announcement_replies FOR SELECT USING (true);
CREATE POLICY "Public insert replies" ON public.announcement_replies FOR INSERT WITH CHECK (true);
CREATE POLICY "Public delete replies" ON public.announcement_replies FOR DELETE USING (true);

-- Groups table
CREATE TABLE public.groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  creator_name TEXT NOT NULL DEFAULT 'Anonyme',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read groups" ON public.groups FOR SELECT USING (true);
CREATE POLICY "Public insert groups" ON public.groups FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update groups" ON public.groups FOR UPDATE USING (true);
CREATE POLICY "Public delete groups" ON public.groups FOR DELETE USING (true);

-- Group members
CREATE TABLE public.group_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  member_name TEXT NOT NULL,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read members" ON public.group_members FOR SELECT USING (true);
CREATE POLICY "Public insert members" ON public.group_members FOR INSERT WITH CHECK (true);
CREATE POLICY "Public delete members" ON public.group_members FOR DELETE USING (true);

-- Group tasks
CREATE TABLE public.group_tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  assigned_to TEXT,
  status TEXT NOT NULL DEFAULT 'todo',
  deadline TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.group_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read group_tasks" ON public.group_tasks FOR SELECT USING (true);
CREATE POLICY "Public insert group_tasks" ON public.group_tasks FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update group_tasks" ON public.group_tasks FOR UPDATE USING (true);
CREATE POLICY "Public delete group_tasks" ON public.group_tasks FOR DELETE USING (true);

-- Triggers for updated_at
CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_groups_updated_at BEFORE UPDATE ON public.groups FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_group_tasks_updated_at BEFORE UPDATE ON public.group_tasks FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
