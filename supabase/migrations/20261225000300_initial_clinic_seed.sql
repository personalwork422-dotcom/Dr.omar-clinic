-- Initial tenant seed for the dedicated Dr. Omar Dental V2 project.
insert into public.clinics(name,slug) values('Dr. Omar Dental Practice','dr-omar-dental') on conflict(slug) do nothing;
insert into public.branches(clinic_id,name,timezone)
select id,'Main branch','Africa/Cairo'
from public.clinics where slug='dr-omar-dental'
on conflict(clinic_id,name) do nothing;
