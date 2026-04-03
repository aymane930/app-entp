import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Trash2, Edit2 } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type Note = Database["public"]["Tables"]["notes"]["Row"];

const Notes = () => {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [subject, setSubject] = useState("");
  const [title, setTitle] = useState("");
  const [grade, setGrade] = useState("");
  const [content, setContent] = useState("");

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ["notes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("notes").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createNote = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("notes").insert({
        subject,
        title,
        grade: grade ? parseFloat(grade) : null,
        content: content || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      resetForm();
      setOpen(false);
      toast.success("Note ajoutée !");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateNote = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("notes").update({
        subject,
        title,
        grade: grade ? parseFloat(grade) : null,
        content: content || null,
      }).eq("id", editingNote!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      resetForm();
      setOpen(false);
      toast.success("Note mise à jour !");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteNote = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("notes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      toast.success("Note supprimée !");
    },
  });

  const resetForm = () => {
    setSubject("");
    setTitle("");
    setGrade("");
    setContent("");
    setEditingNote(null);
  };

  const openEdit = (note: Note) => {
    setEditingNote(note);
    setSubject(note.subject);
    setTitle(note.title);
    setGrade(note.grade?.toString() || "");
    setContent(note.content || "");
    setOpen(true);
  };

  const subjectGroups = notes.reduce((acc, note) => {
    if (!acc[note.subject]) acc[note.subject] = [];
    acc[note.subject].push(note);
    return acc;
  }, {} as Record<string, Note[]>);

  const subjectAverages = Object.entries(subjectGroups).map(([subject, notes]) => {
    const withGrades = notes.filter((n) => n.grade !== null);
    const avg = withGrades.length > 0 ? withGrades.reduce((s, n) => s + (n.grade || 0), 0) / withGrades.length : null;
    return { subject, avg, count: notes.length };
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Notes & Moyennes</h1>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" /> Ajouter</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingNote ? "Modifier la note" : "Nouvelle note"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); editingNote ? updateNote.mutate() : createNote.mutate(); }} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Matière</Label>
                  <Input value={subject} onChange={(e) => setSubject(e.target.value)} required placeholder="ex. Maths" />
                </div>
                <div className="space-y-2">
                  <Label>Note</Label>
                  <Input type="number" step="0.01" value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="Optionnel" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Titre</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="ex. Contrôle chapitre 5" />
              </div>
              <div className="space-y-2">
                <Label>Contenu</Label>
                <Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Notes..." rows={4} />
              </div>
              <Button type="submit" className="w-full">{editingNote ? "Mettre à jour" : "Ajouter"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {subjectAverages.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {subjectAverages.map((s) => (
            <Card key={s.subject} className="card-hover">
              <CardContent className="p-4 text-center">
                <p className="font-medium text-sm">{s.subject}</p>
                <p className="text-2xl font-bold text-primary">{s.avg !== null ? s.avg.toFixed(1) : "—"}</p>
                <p className="text-xs text-muted-foreground">{s.count} note{s.count !== 1 ? "s" : ""}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {isLoading ? (
        <p className="text-muted-foreground">Chargement...</p>
      ) : notes.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">Aucune note. Ajoutez votre première note !</p>
      ) : (
        <div className="grid gap-3">
          {notes.map((note) => (
            <Card key={note.id} className="card-hover">
              <CardContent className="p-4 flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium bg-secondary/30 text-secondary-foreground px-2 py-0.5 rounded">{note.subject}</span>
                    {note.grade !== null && <span className="text-xs font-bold text-primary">{note.grade}</span>}
                  </div>
                  <h3 className="font-medium">{note.title}</h3>
                  {note.content && <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{note.content}</p>}
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(note)}>
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => deleteNote.mutate(note.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notes;
