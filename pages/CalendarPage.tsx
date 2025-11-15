// src/pages/CalendarPage.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { usePermissions } from '../components/auth/PermissionsContext';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { EventClickArg, DateSelectArg } from '@fullcalendar/core';
import EventModal, { EventFormData } from '../components/calendar/EventModal';
import ViewEventModal from '../components/calendar/ViewEventModal';

interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  extendedProps: {
    description: string;
    assigned_to: string[];
    assignedUsernames: string[];
    created_by: string;
  };
}

const CalendarPage: React.FC<{ title: string }> = ({ title }) => {
  const { currentUser } = usePermissions();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [staff, setStaff] = useState<Map<string, string>>(new Map());

  // Modal States
  const [isEditModalOpen, setEditModalOpen] = useState(false);
  const [isViewModalOpen, setViewModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchUsersAndEvents = useCallback(async () => {
    // Fetch all staff/admins to map IDs to usernames
    const { data: profiles } = await supabase.from('profiles').select('id, username');
    const userMap = new Map(profiles?.map(p => [p.id, p.username]));
    setStaff(userMap);

    // Fetch events
    const { data: eventData, error } = await supabase.from('events').select('*');
    if (error) {
      console.error('Error fetching events:', error);
      return;
    }
    
    const formattedEvents: CalendarEvent[] = (eventData || []).reduce<CalendarEvent[]>((acc, event) => {
      if (event.start_time && event.end_time) {
        acc.push({
          id: event.id,
          title: event.title,
          start: new Date(event.start_time),
          end: new Date(event.end_time),
          extendedProps: {
            description: event.description,
            assigned_to: event.assigned_to || [],
            assignedUsernames: (event.assigned_to || []).map((id: string) => userMap.get(id) || 'Unknown'),
            created_by: event.created_by
          }
        });
      }
      return acc;
    }, []);
    
    setEvents(formattedEvents);
  }, []);

  useEffect(() => {
    fetchUsersAndEvents();
  }, [fetchUsersAndEvents]);

  const handleDateSelect = (selectInfo: DateSelectArg) => {
    setSelectedEvent({
      id: undefined,
      title: '',
      description: '',
      assigned_to: [],
      start_time: selectInfo.startStr,
      end_time: selectInfo.endStr,
    });
    setEditModalOpen(true);
  };

  const handleEventClick = (clickInfo: EventClickArg) => {
    setSelectedEvent({
      id: clickInfo.event.id,
      title: clickInfo.event.title,
      start_time: clickInfo.event.start, 
      end_time: clickInfo.event.end,
      start: clickInfo.event.start,
      end: clickInfo.event.end,
      description: clickInfo.event.extendedProps.description,
      assigned_to: clickInfo.event.extendedProps.assigned_to,
      assignedUsernames: clickInfo.event.extendedProps.assignedUsernames,
      created_by: clickInfo.event.extendedProps.created_by
    });
    setViewModalOpen(true);
  };

  const handleSaveEvent = async (eventData: EventFormData) => {
    if (!currentUser) return;
    setIsSaving(true);
    
    // THIS IS THE FIX:
    // Create a base object with all common fields.
    const dataToUpsert: any = {
      id: eventData.id,
      title: eventData.title,
      description: eventData.description,
      start_time: eventData.start_time,
      end_time: eventData.end_time,
      assigned_to: eventData.assigned_to,
    };

    // Only add the 'created_by' field if it's a NEW event (no ID).
    // For an existing event, we DON'T send this field, so the database keeps the original creator.
    if (!eventData.id) {
      dataToUpsert.created_by = currentUser.id;
    }

    const { error } = await supabase.from('events').upsert(dataToUpsert);
    
    if (error) {
      alert(`Error saving event: ${error.message}`);
    } else {
      await fetchUsersAndEvents();
      setEditModalOpen(false);
      setSelectedEvent(null);
    }
    setIsSaving(false);
  };

  const handleDeleteEvent = async () => {
    if (!selectedEvent?.id || !window.confirm("Are you sure you want to delete this event?")) return;
    
    const { error } = await supabase.from('events').delete().eq('id', selectedEvent.id);
    if (error) {
      alert(`Error deleting event: ${error.message}`);
    } else {
      await fetchUsersAndEvents();
      setViewModalOpen(false);
      setSelectedEvent(null);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md h-[1000px] flex flex-col">
      <h1 className="text-3xl font-bold text-text-primary mb-6">{title}</h1>
      <div className="flex-grow">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay'
          }}
          initialView="dayGridMonth"
          events={events}
          editable={true}
          selectable={true}
          selectMirror={true}
          dayMaxEvents={true}
          select={handleDateSelect}
          eventClick={handleEventClick}
        />
      </div>

      <ViewEventModal
        isOpen={isViewModalOpen}
        onClose={() => setViewModalOpen(false)}
        event={selectedEvent}
        onEdit={() => {
          setViewModalOpen(false);
          setEditModalOpen(true);
        }}
        onDelete={handleDeleteEvent}
      />
      
      <EventModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setSelectedEvent(null);
        }}
        onSave={handleSaveEvent}
        eventToEdit={selectedEvent}
        isSaving={isSaving}
      />
    </div>
  );
};

export default CalendarPage;