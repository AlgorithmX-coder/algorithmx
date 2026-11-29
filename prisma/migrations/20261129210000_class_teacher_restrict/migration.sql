-- A teacher's account can no longer be deleted while it owns a class. Before
-- this the delete cascaded: their classes went, and the pupils in them were
-- left with no class at all. No data is changed.
ALTER TABLE "Class" DROP CONSTRAINT "Class_teacherId_fkey";
ALTER TABLE "Class" ADD CONSTRAINT "Class_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
