#!/usr/bin/perl
# Cross-checks files about to be committed against an eBird backup export,
# per CLAUDE.md (Environment) and .claude/rules/security.md (v1.0.78, D-95).
#
#   perl backup-crosscheck.pl <backup.csv> <target files...>
#
# Prints only file:line, the detector and a length or count; never a matched
# value. A planted control, drawn from the backup itself and written in the
# targets' own format (a bare token or phrase on a prose line), runs first and
# must hit every detector, or the run stops with exit 2. Exit 1 means a target
# hit, 0 means clean. The control file is deleted before exit.
use strict; use warnings;
use File::Temp qw(tempdir);

my ($backup, @targets) = @ARGV;
die "usage: backup-crosscheck.pl <backup.csv> <targets...>\n" unless $backup && @targets;

open my $bfh, '<:raw', $backup or die "backup: $!";
my $csv = do { local $/; <$bfh> }; close $bfh;
$csv =~ s/^\xEF\xBB\xBF//;

my (@head, %col, %ids, %places, %comments, %spYR, %regions, $ctlRow);
my @row; my $rowN = 0;
my $len = length $csv;
pos($csv) = 0;
while (pos($csv) < $len) {
  last unless $csv =~ /\G(?:"((?:[^"]|"")*)"|([^,\r\n]*))(,|\r?\n|\z)/gc;
  my ($q, $u, $d) = ($1, $2, $3);
  my $f = defined $q ? ($q =~ s/""/"/gr) : $u;
  push @row, $f;
  next if $d eq ',';
  if (!$rowN++) { @head = @row; @col{@head} = (0..$#head) }
  elsif (@row > 1) { take([@row]) }
  @row = ();
  last if $d eq '';
}
sub take {
  my ($r) = @_;
  my $g = sub { my $i = $col{$_[0]}; defined $i ? ($r->[$i] // '') : '' };
  my ($sid, $lid, $loc, $sp, $date, $st) = map { $g->($_) } ('Submission ID', 'Location ID', 'Location', 'Common Name', 'Date', 'State/Province');
  $ids{$sid} = 1 if $sid =~ /^S[0-9]+$/;
  $ids{$lid} = 1 if $lid =~ /^L[0-9]+$/;
  $places{lc $loc} = 1 if length($loc) >= 10;
  for my $c ($g->('Observation Details'), $g->('Species Comments'), $g->('Checklist Comments')) {
    my $n = norm($c); $comments{$n} = 1 if length($n) >= 40;
  }
  my ($y) = $date =~ /^((?:19|20)[0-9]{2})-/;
  if (length($sp) >= 4 && $y && $st =~ /^[A-Z]{2}-[A-Z0-9]{1,3}$/) { $spYR{lc $sp}{"$y|$st"} = 1; $ctlRow //= [$sp, $y, $st] }
  $regions{$st} = 1 if $st =~ /^[A-Z]{2}-[A-Z0-9]{1,3}$/;
}
sub norm { my $s = lc shift; $s =~ s/\s+/ /g; $s =~ s/^ | $//g; $s }

my @spNames = sort { length $b <=> length $a } keys %spYR;
my $W = 40;
printf "backup: rows=%d ids=%d places>=10=%d comments>=40=%d species-with-year-region=%d regions=%d\n",
  $rowN - 1, scalar(keys %ids), scalar(keys %places), scalar(keys %comments), scalar(@spNames), scalar(keys %regions);

sub scan {
  my (@files) = @_;
  my %hit;
  my %shingle; # 40-char windows of each file's normalized text -> "file:line"
  for my $f (@files) {
    open my $fh, '<', $f or die "$f: $!";
    my @lines = <$fh>; close $fh;
    my %regionsHere;
    for my $i (0..$#lines) {
      my $l = $lines[$i]; my $ll = lc $l; my $at = "$f:" . ($i + 1);
      while ($l =~ /\b([SL][0-9]+)\b/g) { if ($ids{$1}) { print "$at backup-id len=" . length($1) . "\n"; $hit{id}++ } }
      for my $p (keys %places) { if (index($ll, $p) >= 0) { print "$at backup-place len=" . length($p) . "\n"; $hit{place}++ } }
      my @yrs = $l =~ /\b((?:19|20)[0-9]{2})\b/g;
      my @rgs = $l =~ /\b([A-Z]{2}-[A-Z0-9]{1,3})\b/g;
      $regionsHere{$_} = 1 for grep { $regions{$_} } @rgs;
      if (@yrs && @rgs) {
        for my $sp (@spNames) {
          next if index($ll, $sp) < 0;
          my $pairs = $spYR{$sp};
          for my $y (@yrs) { for my $r (@rgs) { if ($pairs->{"$y|$r"}) { print "$at species+year+region species-len=" . length($sp) . "\n"; $hit{spyr}++ } } }
        }
      }
      my $n = norm($l);
      for (my $k = 0; $k + $W <= length $n; $k++) { $shingle{substr($n, $k, $W)} //= $at }
    }
    my $nr = scalar keys %regionsHere; my $tot = scalar keys %regions;
    if ($nr >= 3 || ($tot >= 2 && $nr == $tot)) { print "$f region-set backup-regions-present=$nr of $tot\n"; $hit{regions}++ }
  }
  for my $c (keys %comments) {
    for (my $k = 0; $k + $W <= length $c; $k++) {
      my $at = $shingle{substr($c, $k, $W)};
      if ($at) { print "$at comment-run len>=$W\n"; $hit{comment}++; last }
    }
  }
  return \%hit;
}

# Planted control.
my $dir = tempdir(CLEANUP => 1);
my $ctl = "$dir/planted-control.md";
my ($someId) = sort keys %ids; my ($somePlace) = sort keys %places; my ($someComment) = sort { length $b <=> length $a } keys %comments;
my @need = ('id', 'place', 'comment', 'spyr', 'regions');
open my $cfh, '>', $ctl or die;
print $cfh "- The record named $someId in passing.\n" if $someId;
print $cfh "- A walk at $somePlace last spring.\n" if $somePlace;
print $cfh "- They wrote: " . substr($someComment, 0, 60) . " and so on.\n" if $someComment;
print $cfh "- $ctlRow->[0] in $ctlRow->[1] at $ctlRow->[2].\n" if $ctlRow;
my @allRegions = sort keys %regions;
print $cfh "- Regions: @allRegions[0 .. ($#allRegions < 4 ? $#allRegions : 4)]\n" if @allRegions >= 2;
close $cfh;
print "== planted control\n";
my $c = scan($ctl);
my @miss = grep { !$c->{$_} } @need;
if (@miss) { print "CONTROL FAILED: no hit for @miss (the backup may lack that field, or the detector is broken)\n"; exit 2 }
print "control: every detector hit (@need)\n== targets\n";
my $t = scan(@targets);
my $total = 0; $total += $_ for values %$t;
print "TOTAL target hits: $total\n";
exit($total ? 1 : 0);
