// CSM 255 Open-Source Operating Systems: past multiple-choice questions.
//
// Transcribed from four phone photos that were mixed into "Electronics Past Papers.pdf" (pages 19–22).
// They come from at least two older Linux papers (question numbers restart), shot at an angle with
// edges cut off; page 21 is badly blurred. Only questions whose stem and options could be read (or
// reconstructed with confidence) are here. Where part of a question had to be reconstructed, or the
// paper is dated, `sourceIssue` says so. There was no answer key; every answer was worked out
// independently and checked against current Ubuntu documentation.

export type LinuxPastTopic = "open-source" | "commands" | "admin" | "servers";

export const LINUX_PAST_TOPICS: { id: LinuxPastTopic; label: string }[] = [
  { id: "open-source", label: "Open source & Linux history" },
  { id: "commands", label: "Commands, files & wildcards" },
  { id: "admin", label: "Users, disks & booting" },
  { id: "servers", label: "Servers & network services" },
];

export interface LinuxPastQuestion {
  id: string;
  topic: LinuxPastTopic;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  source: { pdf: string; page: number; originalNumber: string };
  sourceIssue?: string;
}

const PDF = "Linux past questions (photos)";
let n = 0;
function q(
  page: number,
  num: string,
  topic: LinuxPastTopic,
  question: string,
  options: string[],
  correctIndex: number,
  explanation: string,
  sourceIssue?: string
): LinuxPastQuestion {
  n += 1;
  return { id: `linux-pq-${n}`, topic, question, options, correctIndex, explanation, source: { pdf: PDF, page, originalNumber: num }, ...(sourceIssue ? { sourceIssue } : {}) };
}

export const linuxPastPaper: LinuxPastQuestion[] = [
  // ---- Open source and history ----
  q(21, "?", "open-source", "What does GNU stand for?", ["GNU's Not Unix", "Greek Needed Unix", "General Unix", "General Noble Unix"], 0,
    "GNU is a recursive acronym: GNU's Not Unix. Richard Stallman started the GNU Project in 1983 to build a complete free, Unix-like operating system. Linux supplied the kernel that GNU still lacked, which is why the FSF calls the result GNU/Linux.",
    "Page 21 is badly blurred; the stem and options are legible but the question number is not."),
  q(22, "26", "open-source", "What does FSF stand for?", ["Free Software File", "File Server First", "First Serve First", "Free Software Foundation"], 3,
    "The Free Software Foundation, founded by Richard Stallman in 1985 to support the GNU Project and promote free software (the four freedoms). The GNU GPL is its best-known licence."),
  q(22, "23", "open-source", "The following are Linux distributions except:", ["Red Hat", "Debian", "FreeBSD", "SuSE"], 2,
    "FreeBSD is a complete Unix-like operating system descended from BSD Unix, with its own kernel. It is open source but not Linux. Red Hat, Debian (Ubuntu's parent) and SUSE all use the Linux kernel."),
  q(22, "30", "open-source", "The default graphical (X11) desktop environment in most open-source operating systems is:", ["GNOME", "KDE", "Desktop", "Ubuntu Desktop"], 0,
    "GNOME is the default desktop on Ubuntu, Fedora, Debian and Red Hat Enterprise Linux. KDE Plasma is the other major environment (the default on Kubuntu and openSUSE). 'Desktop' is not an environment, and 'Ubuntu Desktop' is an edition of Ubuntu that ships GNOME.",
    "Which desktop is 'default' depends on the distribution; GNOME is the best answer because it is the default on the most widely used ones. Modern GNOME runs on Wayland rather than X11 by default."),

  // ---- Commands, files and wildcards ----
  q(21, "54", "commands", "Which of the following serves as the command interpreter in UNIX?", ["Shell", "Kernel", "Application", "Compiler"], 0,
    "The shell (bash, sh, zsh) reads what you type, interprets it, and starts programs. The kernel manages hardware and resources; it does not interpret commands. A compiler translates a whole program in advance.",
    "Option A is hidden by a shadow in the photo; from the question it is almost certainly 'Shell'."),
  q(22, "22", "commands", "Find files of type file (not directory, pipe, etc.) that end in .conf:", ['ls -type f -name "*.conf"', 'vi -type f -name "*.conf"', 'find -type f -name "*.conf"', 'cat -type f -name "*.conf"'], 2,
    "find searches a directory tree: -type f keeps only regular files and -name \"*.conf\" matches the name. With no starting path, GNU find starts at the current directory. ls, vi and cat have no -type or -name options. Quote the pattern so the shell does not expand *.conf itself."),
  q(22, "31", "commands", "Use a single command to remove the directory ~/testbackup and all its contents:", ["rm -rf ~/testbackup", "rmdir ~/testbackup", "remove ~/testbackup", "mv ~/testbackup"], 0,
    "rm -r removes a directory recursively and -f stops it asking or complaining. rmdir only removes empty directories, there is no remove command, and mv moves rather than deletes. Check with pwd and ls first: rm -rf does not use a recycle bin."),
  q(22, "32", "commands", "Which command will NOT list the files chap01, chap02 and chap04?", ["ls chap*", "ls chap[124]", "ls -x chap0[124]", "ls chap0[124]"], 1,
    "[124] matches exactly one character from the set. chap[124] means chap1, chap2 or chap4: four letters and one digit, so it cannot match chap01. chap0[124] matches chap01, chap02 and chap04, and chap* matches anything starting with chap. Try it in the wildcard tester."),
  q(22, "33", "commands", "The mv command in Linux is used for:", ["Moving a file only", "Moving and renaming files", "Moving a file while keeping the original copy", "Moving a file to be deleted"], 1,
    "mv moves files and directories, and renaming is just a move within the same directory (mv old.txt new.txt). Keeping the original is what cp does."),
  q(20, "8", "commands", "Which command gives execute permission to the owner, group and others on a file named report?", ["chmod ugo+x report", "chmod u+x report", "chmod ugo+rw report", "chmod ugo+r report"], 0,
    "In symbolic mode, u, g and o pick the owner, group and others, + adds a permission and x is execute. ugo+x (or a+x, or just +x) adds execute for all three. u+x adds it only for the owner; rw and r are read/write, not execute.",
    "The right-hand edge of this question is cut off in the photo; the stem was reconstructed from the visible words and the options."),

  // ---- Users, disks and booting ----
  q(20, "1", "admin", "Which command checks and repairs filesystems on partitions that were improperly shut down or are otherwise potentially corrupt?", ["chkdsk", "scandisk", "fsck", "fdisk"], 2,
    "fsck (filesystem check) checks and repairs Linux filesystems such as ext4; run it on an unmounted filesystem. chkdsk and scandisk are the Windows/DOS tools, and fdisk edits partition tables.",
    "The start of the question is cut off in the photo; it was reconstructed from the visible words."),
  q(20, "2", "admin", "Which Linux command can be used to determine the available space on local hard-disk partitions?", ["free", "df", "du", "fdisk"], 1,
    "df (disk free) shows each mounted filesystem's size, used and available space; df -h prints it in human-readable units. free shows memory (RAM and swap), du shows how much space files and directories use, and fdisk manages partitions."),
  q(20, "3", "admin", "Which command line can be used to restart a running Linux system immediately?", ["restart --delay=0", "reboot -w", "halt -p", "shutdown -r now"], 3,
    "shutdown -r now reboots (-r) immediately (now); it needs sudo. reboot -w only writes the wtmp record without rebooting, halt -p powers off, and there is no restart command."),
  q(20, "4", "admin", "Which Linux command can be used to create a new user account?", ["newuser", "useradd", "mkuser", "usercfg"], 1,
    "useradd is the low-level tool (sudo useradd -m name also creates the home directory). On Ubuntu, adduser is the friendlier front end that also sets the password. newuser, mkuser and usercfg do not exist on Linux."),
  q(20, "7", "admin", "Which program is used to schedule particular jobs or programs to run at particular times on the system?", ["vi", "Outlook", "scheduler", "cron"], 3,
    "The cron daemon runs jobs from crontab files (edit yours with crontab -e). A line such as 0 2 * * * /usr/local/bin/backup.sh runs a backup at 02:00 every day. vi is a text editor."),
  q(20, "9", "admin", "LILO:", ["stands for Linux Loader", "is the Linux boot loader", "is a tool used to boot Linux", "All of the above"], 3,
    "LILO (LInux LOader) was an early Linux boot loader: it loads the kernel at start-up. It has since been replaced by GRUB 2, which Ubuntu uses.",
    "LILO is no longer used by mainstream distributions; today's answer would be GRUB."),
  q(22, "24", "admin", "In which directory do you keep the files that are copied into every new user's home directory?", ["/usr/tmp", "/etc/default", "/etc/skel", "/etc/users"], 2,
    "/etc/skel (skeleton) holds the template files, such as .bashrc and .profile, that adduser or useradd -m copies into a new home directory. /etc/default holds default settings for programs (e.g. /etc/default/useradd).",
    "The paper words this as storing 'temporary files used for creating user directories'; they are template files rather than temporary ones."),
  q(22, "27", "admin", "Which of the following is a valid format for mounting a CD-ROM drive?", ["mount -t iso9660 /dev/cdrom /mnt/cdrom", "mount /dev/cdrom", "mount /mnt/cdrom", "All of the above"], 3,
    "The full form names the filesystem type (iso9660 for CDs), the device and the mount point. The short forms also work when /etc/fstab already has a line for the CD-ROM: mount then looks up the missing part there.",
    "B and C only work when /etc/fstab has an entry for the drive, which the question assumes."),
  q(22, "29", "admin", "For the BIOS to load an operating system, it looks for instructions on the first sector of the hard drive, which is the:", ["MBR", "Swap", "/", "OS"], 0,
    "The Master Boot Record is the first 512-byte sector of a disk: it holds the first stage of the boot loader and the partition table. Newer machines use UEFI with a GPT disk and an EFI system partition instead."),
  q(22, "25", "admin", "Which command is most appropriate for updating the firewall package ipchains-1.3.9-5.i386.rpm on Red Hat?", ["rpm -qip ipchains", "rpm -Uvh ipchains", "rpm -i ipchains*.i386.rpm", "rpm -e ipchains-1.3.9-5.i386.rpm"], 1,
    "rpm -U upgrades (installing if necessary), with -v for verbose output and -h for hash marks. -qip queries a package file, -i installs a package alongside, and -e erases one. On Ubuntu the equivalents are apt (sudo apt install --only-upgrade pkg) and dpkg -i for a .deb file.",
    "A Red Hat question with dated tools (ipchains was replaced by iptables and then nftables). Strictly, -Uvh needs the .rpm file name, but B is still the only upgrade option."),

  // ---- Servers and network services ----
  q(19, "62", "servers", "Which file would you edit to configure a secondary DNS server on Ubuntu?", ["/etc/bind/named.conf.local", "/etc/bind9/named.conf.local", "/etc/bind/named.conf.options", "/etc/bind9/named.conf.options"], 0,
    "BIND's configuration lives in /etc/bind (there is no /etc/bind9 directory, even though the package is called bind9). Zones, including a secondary zone (type secondary; with the primary's address), are declared in named.conf.local."),
  q(19, "63", "servers", "Which file would you edit to configure a caching DNS server on Ubuntu?", ["/etc/bind/named.conf.local", "/etc/bind9/named.conf.local", "/etc/bind/named.conf.options", "/etc/bind9/named.conf.options"], 2,
    "A caching-only server needs no zones of its own: you set forwarders (and recursion settings) in the options block, in /etc/bind/named.conf.options."),
  q(19, "64", "servers", "Which of the following installs a useful package for testing and troubleshooting DNS issues?", ["sudo apt-get install dnspack", "sudo apt install dnsutils", "sudo apt-get install dnsutil…", "sudo apt install dnspack"], 1,
    "dnsutils provides dig and nslookup (on Ubuntu 24.04 it pulls in bind9-dnsutils). There is no dnspack package.",
    "Option C is cut off at the edge of the photo. If it reads 'dnsutils', it would also be correct, since apt-get and apt install packages the same way."),
  q(20, "5", "servers", "Which TCP/IP network utility is BEST used to find the hardware (Ethernet/MAC) address of the network card(s) in the machine?", ["netstat", "ifconfig", "ethers", "arpwatch"], 1,
    "ifconfig shows each interface with its MAC address (ether …). On current Ubuntu, ifconfig belongs to the old net-tools package; the modern command is ip link (or ip a). netstat shows connections, /etc/ethers is a file, and arpwatch monitors other machines' ARP traffic."),
  q(20, "6", "servers", "Which service lets a Linux system share files and printers with a Windows network and access Windows files?", ["NFS", "Samba", "FTP", "SCP"], 1,
    "Samba implements Windows' SMB/CIFS file and printer sharing, so Linux can serve and use Windows shares. NFS is the Unix-to-Unix network filesystem, and FTP and SCP copy files rather than share them.",
    "The start of this question is cut off in the photo; it was reconstructed from the visible words ('…Windows network, and for … Windows files?')."),
  q(21, "55", "servers", "What is the name of the configuration file for the DHCP service on Ubuntu Server?", ["dhcp.conf", "dhcpd.conf", "dhcpservice.conf", "dhclient.conf"], 1,
    "The ISC DHCP server (isc-dhcp-server) reads /etc/dhcp/dhcpd.conf: the d is for daemon. dhclient.conf configures the DHCP client side.",
    "Ubuntu now recommends the Kea DHCP server, which uses /etc/kea/kea-dhcp4.conf; the paper predates that."),
  q(21, "56", "servers", "What is the name of the configuration file for proxy (Squid) services on Ubuntu?", ["squid.conf", "squid1.conf", "squid2.conf", "squid3.conf"], 0,
    "Squid reads /etc/squid/squid.conf. Older Ubuntu releases packaged Squid 3 as squid3 with /etc/squid3/squid.conf, but the file itself was still called squid.conf."),
];

/** Questions on the photos that could not be used. */
export const LINUX_PAST_OMITTED = [
  "Page 19 (left column): the squid, DHCP-server and DNS installation questions; their left half is cut off.",
  "Page 19, Q65–66: the squid restart question; the options run off the edge.",
  "Page 20, Q10–11: the maximum swap partition size and 'What does OSS stand for?'; the options are cut off.",
  "Page 21: about six questions (open-source shells, a jobs listing, the single-character wildcard) are too blurred to read.",
  "Page 22, Q28: 'change to the parent directory'; the options cannot be read. (The answer is cd ..)",
];
