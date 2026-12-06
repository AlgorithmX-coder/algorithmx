import { describe, expect, it } from "vitest";
import { DIRECTORY, cardLine, filterPeople, peopleList } from "./people";
import { EMPTY_TODO, applyTodo, countIn, flaggedEmail, tasksIn, todoOf, type TodoState } from "./todo";
import type { Contact, Message } from "./mail";

const contact = (name: string, address: string, detail?: string): Contact => ({ name, address, detail, lastUsed: 0 });

describe("People", () => {
  it("lists the shared cast once each, A to Z, with the address book's extra people", () => {
    const list = peopleList([contact("Sam Ellis", "sam.ellis@kentbakery.example", "Baker, Kent Bakery"), contact("Daniel Okafor", "DANIEL.OKAFOR@northfieldsupplies.example", "someone else")]);
    expect(list.map((c) => c.name)).toEqual(["Daniel Okafor", "Emma Clarke", "Priya Shah", "Ravi Desai", "Sam Ellis", "Sarah Patel", "Tom Hale"]);
    /* the shared person keeps their signature details */
    expect(list.find((c) => c.name === "Daniel Okafor")).toMatchObject({ title: "Office Manager", company: "Northfield Supplies", phone: "01632 960 400" });
    /* an address-book contact's line is split into job and company */
    expect(list.find((c) => c.name === "Sam Ellis")).toMatchObject({ title: "Baker", company: "Kent Bakery" });
  });
  it("reads a supplier or customer line as a company, and a plain line as a job", () => {
    const list = peopleList([contact("Kent Flour Mills", "orders@kentflour.example", "Kent Flour Mills (a supplier)"), contact("Sam Evans", "sam.evans@northfieldsupplies.example", "Warehouse Operative")]);
    expect(list.find((c) => c.name === "Kent Flour Mills")).toEqual({ name: "Kent Flour Mills", address: "orders@kentflour.example", company: "Kent Flour Mills" });
    expect(list.find((c) => c.name === "Sam Evans")).toMatchObject({ title: "Warehouse Operative" });
  });
  it("gives phones only where the modules agree", () => {
    expect(DIRECTORY.find((c) => c.name === "Ravi Desai")?.phone).toBeUndefined();
    expect(DIRECTORY.find((c) => c.name === "Tom Hale")?.phone).toBe("01632 960 552");
  });
  it("searches name, email, job and company, every word", () => {
    const list = peopleList([]);
    expect(filterPeople(list, "harlow").map((c) => c.name)).toEqual(["Tom Hale"]);
    expect(filterPeople(list, "warehouse sarah").map((c) => c.name)).toEqual(["Sarah Patel"]);
    expect(filterPeople(list, "priya.shah@").map((c) => c.name)).toEqual(["Priya Shah"]);
    expect(filterPeople(list, "  ")).toHaveLength(list.length);
    expect(filterPeople(list, "zebra")).toEqual([]);
  });
  it("writes the line under a name", () => {
    expect(cardLine({ name: "A", address: "a@b", title: "IT Support", company: "Northfield Supplies" })).toBe("IT Support, Northfield Supplies");
    expect(cardLine({ name: "A", address: "a@b" })).toBe("");
  });
});

describe("To Do", () => {
  const add = (t: TodoState, title: string, list: "myday" | "important" | "tasks" | "flagged", now: number) => applyTodo(t, { type: "add", title, list, now });
  it("adds a task to the list it was typed in, and to Tasks", () => {
    let t = add(EMPTY_TODO, "  Ring   Tom about HP-2291 ", "myday", 1);
    t = add(t, "Order cups", "tasks", 2);
    t = add(t, "Pay Harlow", "important", 3);
    expect(t.tasks.map((x) => x.title)).toEqual(["Ring Tom about HP-2291", "Order cups", "Pay Harlow"]);
    expect(tasksIn(t, "myday").open.map((x) => x.title)).toEqual(["Ring Tom about HP-2291"]);
    expect(tasksIn(t, "important").open.map((x) => x.title)).toEqual(["Pay Harlow"]);
    expect(tasksIn(t, "tasks").open.map((x) => x.title)).toEqual(["Pay Harlow", "Order cups", "Ring Tom about HP-2291"]);
  });
  it("ignores an empty task, and never adds one to Flagged email", () => {
    expect(add(EMPTY_TODO, "   ", "tasks", 1)).toBe(EMPTY_TODO);
    expect(add(EMPTY_TODO, "Something", "flagged", 1)).toBe(EMPTY_TODO);
  });
  it("ticks a task done and back, and stars it", () => {
    let t = add(EMPTY_TODO, "Order cups", "tasks", 1);
    const id = t.tasks[0].id;
    t = applyTodo(t, { type: "toggle", id });
    expect(tasksIn(t, "tasks")).toMatchObject({ open: [], done: [{ title: "Order cups" }] });
    t = applyTodo(t, { type: "toggle", id });
    t = applyTodo(t, { type: "star", id });
    expect(tasksIn(t, "important").open.map((x) => x.title)).toEqual(["Order cups"]);
    expect(countIn({ messages: [], todo: t }, "important")).toBe(1);
  });
  it("finds flagged email, but not in Deleted Items or Junk", () => {
    const msg = (id: string, folder: string, flagged: boolean, time: number) => ({ id, folder, flagged, time }) as unknown as Message;
    const mail = { messages: [msg("a", "inbox", true, 1), msg("b", "inbox", false, 2), msg("c", "deleted", true, 3), msg("d", "archive", true, 4)] };
    expect(flaggedEmail(mail).map((m) => m.id)).toEqual(["d", "a"]);
    expect(countIn({ ...mail, todo: undefined }, "flagged")).toBe(2);
    expect(todoOf({})).toBe(EMPTY_TODO);
  });
});
