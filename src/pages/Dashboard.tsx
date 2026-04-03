import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckSquare, Clock, BookOpen, Bell, TrendingUp, AlertTriangle, Megaphone, Users } from "lucide-react";
import { format, isAfter, isBefore, addDays } from "date-fns";

const Dashboard = () => {
  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tasks").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: notes = [] } = useQuery({
    queryKey: ["notes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("notes").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications-unread"],
    queryFn: async () => {
      const { data, error } = await supabase.from("notifications").select("*").eq("is_read", false);
      if (error) throw error;
      return data;
    },
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ["announcements"],
    queryFn: async () => {
      const { data, error } = await supabase.from("announcements").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: groups = [] } = useQuery({
    queryKey: ["groups"],
    queryFn: async () => {
      const { data, error } = await supabase.from("groups").select("*");
      if (error) throw error;
      return data;
    },
  });

  const todoCount = tasks.filter((t) => t.status === "todo").length;
  const inProgressCount = tasks.filter((t) => t.status === "in_progress").length;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const overdueTasks = tasks.filter((t) => t.deadline && isBefore(new Date(t.deadline), new Date()) && t.status !== "done");
  const upcomingTasks = tasks.filter((t) => t.deadline && isAfter(new Date(t.deadline), new Date()) && isBefore(new Date(t.deadline), addDays(new Date(), 7)) && t.status !== "done");

  const gradesWithValues = notes.filter((n) => n.grade !== null);
  const avgGrade = gradesWithValues.length > 0
    ? gradesWithValues.reduce((sum, n) => sum + (n.grade || 0), 0) / gradesWithValues.length
    : null;

  const stats = [
    { title: "À faire", value: todoCount, icon: CheckSquare, color: "text-primary" },
    { title: "En cours", value: inProgressCount, icon: Clock, color: "text-secondary" },
    { title: "Terminées", value: doneCount, icon: TrendingUp, color: "text-green-600" },
    { title: "Moyenne", value: avgGrade !== null ? avgGrade.toFixed(1) : "—", icon: BookOpen, color: "text-primary" },
    { title: "Annonces", value: announcements.length, icon: Megaphone, color: "text-secondary" },
    { title: "Groupes", value: groups.length, icon: Users, color: "text-primary" },
    { title: "Non lues", value: notifications.length, icon: Bell, color: "text-destructive" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Tableau de bord</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="card-hover">
            <CardContent className="p-4 flex flex-col items-center text-center">
              <stat.icon className={`h-6 w-6 mb-2 ${stat.color}`} />
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.title}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {overdueTasks.length > 0 && (
        <Card className="border-destructive/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-4 w-4" /> Tâches en retard
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {overdueTasks.map((task) => (
                <li key={task.id} className="text-sm flex justify-between">
                  <span>{task.title}</span>
                  <span className="text-muted-foreground">{task.deadline && format(new Date(task.deadline), "d MMM")}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {upcomingTasks.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-secondary" /> Cette semaine
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {upcomingTasks.map((task) => (
                <li key={task.id} className="text-sm flex justify-between">
                  <span>{task.title}</span>
                  <span className="text-muted-foreground">{task.deadline && format(new Date(task.deadline), "d MMM")}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Dashboard;
